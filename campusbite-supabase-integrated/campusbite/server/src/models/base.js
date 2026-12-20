import { supabase } from '../config/db.js';
import { randomUUID } from 'node:crypto';

const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
const pathValues = (obj, path) => path.split('.').reduce((vals, key) => vals.flatMap(v => Array.isArray(v) ? (/^\d+$/.test(key) ? [v[Number(key)]] : v.map(x => x?.[key])) : [v?.[key]]), [obj]);
function condition(values, expected) {
  const vals = values.flat(Infinity).filter(v => v !== undefined);
  if (expected instanceof RegExp) return vals.some(v => expected.test(String(v ?? '')));
  if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
    return Object.entries(expected).every(([op, val]) => {
      if (op === '$gt') return vals.some(v => new Date(v) > new Date(val));
      if (op === '$gte') return vals.some(v => new Date(v) >= new Date(val));
      if (op === '$lt') return vals.some(v => new Date(v) < new Date(val));
      if (op === '$lte') return vals.some(v => new Date(v) <= new Date(val));
      if (op === '$in') return vals.some(v => val.some(x => String(x) === String(v)));
      if (op === '$nin') return vals.every(v => !val.some(x => String(x) === String(v)));
      if (op === '$ne') return vals.every(v => String(v) !== String(val));
      if (op === '$exists') return val ? vals.length > 0 : vals.length === 0;
      return false;
    });
  }
  return vals.some(v => v instanceof Date || expected instanceof Date ? new Date(v).getTime() === new Date(expected).getTime() : String(v) === String(expected));
}
function matches(row, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(f => matches(row, f));
    if (key === '$and') return value.every(f => matches(row, f));
    const normalizedKey = key === '_id' ? 'id' : key.replace(/^_id\./, 'id.');
    return condition(pathValues(row, normalizedKey), value);
  });
}
function decorateArray(arr, itemIds = false) {
  const out = (arr || []).map(item => {
    const x = { ...item };
    if (itemIds) x._id ??= x.id ?? randomUUID();
    if (x.user && typeof x.user === 'object') x.user = x.user.id || x.user._id;
    return x;
  });
  Object.defineProperty(out, 'id', { enumerable: false, value(id) { return out.find(x => String(x._id) === String(id)); } });
  out.forEach((item, index) => Object.defineProperty(item, 'deleteOne', { enumerable: false, value() { out.splice(out.indexOf(item), 1); } }));
  return out;
}
function decorate(row, Model) {
  if (!row) return null;
  const doc = { ...row, _id: row.id };
  if (Model.name === 'Deal') doc.reservations = decorateArray(row.reservations, true);
  if (Model.name === 'GroupOrder') { doc.items = decorateArray(row.items, true); doc.participants = decorateArray(row.participants, false); }
  doc.toJSON = () => {
    const result = {};
    for (const [k, v] of Object.entries(doc)) if (typeof v !== 'function') result[k] = clone(v);
    return result;
  };
  doc.save = async () => {
    doc.updatedAt = new Date().toISOString();
    if (Model.name === 'Deal') doc.reservations.forEach(x => { x._id ??= randomUUID(); x.createdAt ??= new Date().toISOString(); });
    if (Model.name === 'GroupOrder') doc.items.forEach(x => { x._id ??= randomUUID(); });
    const payload = doc.toJSON(); delete payload._id; delete payload.id;
    const { data, error } = await supabase.from(Model.table).update(payload).eq('id', doc._id).select().single();
    if (error) throw error;
    Object.assign(doc, decorate(data, Model)); return doc;
  };
  doc.deleteOne = async () => { const { error } = await supabase.from(Model.table).delete().eq('id', doc._id); if (error) throw error; };
  return doc;
}

class Query {
  constructor(Model, filter, single = false) { this.Model = Model; this.filter = filter || {}; this.single = single; this.max = null; this.sortBy = null; }
  select() { return this; }
  sort(spec) { this.sortBy = spec; return this; }
  limit(n) { this.max = n; return this; }
  async run() {
    let q = supabase.from(this.Model.table).select('*');
    const { data, error } = await q;
    if (error) throw error;
    let rows = (data || []).filter(r => matches(r, this.filter));
    if (this.sortBy) { const [field, dir] = Object.entries(this.sortBy)[0]; rows.sort((a,b) => (new Date(a[field] || 0) - new Date(b[field] || 0)) * (dir < 0 ? -1 : 1)); }
    if (this.max != null) rows = rows.slice(0, this.max);
    const result = rows.map(r => decorate(r, this.Model));
    return this.single ? (result[0] || null) : result;
  }
  then(resolve, reject) { return this.run().then(resolve, reject); }
}

export class BaseModel {
  static table = '';
  static find(filter = {}) { return new Query(this, filter); }
  static findOne(filter = {}) { return new Query(this, filter, true); }
  static findById(id) { return new Query(this, { id }, true); }
  static async countDocuments(filter = {}) { return (await new Query(this, filter).run()).length; }
  static async create(input) {
    if (Array.isArray(input)) return Promise.all(input.map(x => this.create(x)));
    const row = { ...clone(input), id: input.id || input._id || randomUUID() };
    delete row._id;
    if (this.table === 'deals') row.reservations ??= [];
    if (this.table === 'group_orders') { row.participants ??= []; row.items ??= []; }
    const { data, error } = await supabase.from(this.table).insert(row).select().single();
    if (error) throw error;
    return decorate(data, this);
  }
  static async findByIdAndDelete(id) {
    const doc = await this.findById(id); if (!doc) return null; await doc.deleteOne(); return doc;
  }
  static async findOneAndUpdate(filter, update, options = {}) {
    let doc = await this.findOne(filter);
    if (!doc && !options.upsert) return null;
    if (!doc) return this.create({ ...filter, ...(update.$set || update) });
    Object.assign(doc, update.$set || update); await doc.save(); return doc;
  }
  static async updateMany(filter, update) {
    const docs = await this.find(filter); for (const doc of docs) { Object.assign(doc, update.$set || update); await doc.save(); }
    return { modifiedCount: docs.length };
  }
  static async deleteMany(filter = {}) { const docs = await this.find(filter); for (const d of docs) await d.deleteOne(); return { deletedCount: docs.length }; }
}
