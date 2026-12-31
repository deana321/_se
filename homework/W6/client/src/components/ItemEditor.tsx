import { useState, type FormEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { categories, palette, seasons, slots, type Item } from '../types';
import { preparePhoto } from '../services/api';
import { Modal, useCloset } from './shared';

export default function ItemEditor({ item, close }: { item?: Item; close: () => void }) {
  const { looks, change, notify } = useCloset();
  const [photo, setPhoto] = useState('');
  const [color, setColor] = useState(item?.color ?? '黑');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const used = item && looks.find(look => look.items.includes(item.id));

  async function upload(file: File) {
    setBusy(true); setError('');
    try { setPhoto(await preparePhoto(file)); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photo && !item) return setError('請先上傳單品照片');
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await change(item ? `/api/items/${item.id}` : '/api/items', item ? 'PUT' : 'POST', {
        name: fields.get('name'), category: fields.get('category') ?? item?.category,
        color, season: fields.get('season'), photo: photo ? photo.split(',')[1] : undefined,
      });
      close(); notify(item ? '已更新單品' : '已加入我的衣櫃');
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  async function remove() {
    if (!item || !confirm(`要刪除「${item.name}」嗎？`)) return;
    setBusy(true);
    try { await change(`/api/items/${item.id}`, 'DELETE'); close(); notify('已刪除單品'); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }
  return <Modal title={item ? '編輯單品' : '新增單品'} close={close}>
    <form onSubmit={save} className="stack">
      <label className="upload">
        {(photo || item) && <img src={photo || item?.image} alt="單品預覽"/>}
        <span><Upload size={18}/>{photo || item ? '更換照片' : '上傳單品照片'}</span>
        <small>建議選用淺色背景的單品照 · JPG / PNG / WebP</small>
        <input type="file" aria-label="單品照片" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e => {
          const file = e.target.files?.[0]; if (file) upload(file); e.target.value = '';
        }} />
      </label>
      <label>單品名稱<input name="name" required maxLength={50} defaultValue={item?.name} placeholder="例如：白色亞麻襯衫"/></label>
      <div className="pair">
        <label>分類<select name="category" defaultValue={item?.category} disabled={!!used}>
          {slots.map(k => <option value={k} key={k}>{categories[k]}</option>)}
        </select></label>
        <label>季節<select name="season" defaultValue={item?.season}>
          {seasons.map(s => <option key={s}>{s}</option>)}
        </select></label>
      </div>
      <div>顏色 · {color}<div className="swatches">{Object.entries(palette).map(([key, value]) =>
        <button type="button" key={key} title={key} aria-label={key} aria-pressed={key === color} style={{ background: value }} onClick={() => setColor(key)}/>)}</div></div>
      {used && <small>「{used.name}」使用了這件單品。若要更改分類或刪除，請先刪除使用它的造型。</small>}
      {error && <p role="alert">{error}</p>}
      <div className="row actions">
        {item && <button type="button" className="text" disabled={busy || !!used} onClick={remove}><Trash2/>刪除單品</button>}
        <button className="primary" disabled={busy}>{item ? '儲存變更' : '加入衣櫃'}</button>
      </div>
    </form>
  </Modal>;
}
