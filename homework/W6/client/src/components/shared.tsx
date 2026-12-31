import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import { categories, slots, type Category, type Draft, type Item, type Wardrobe } from '../types';

type Closet = Wardrobe & {
  draft: Draft;
  setDraft: (d: Draft) => void;
  edit: (item?: Item) => void;
  change: (url: string, method: string, body?: unknown) => Promise<{ id: number } | undefined>;
  notify: (text: string) => void;
};
export const ClosetContext = createContext<Closet | null>(null);
export const useCloset = () => useContext(ClosetContext)!;

export function Heading({ title, accent, label, children }: {
  title: string; accent?: string; label: string; children?: ReactNode;
}) {
  return <div className="heading">
    <h1>{title}{accent && <> <em>{accent}</em></>}<span>{label}</span></h1>
    {children}
  </div>;
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={close} onClick={e => { if (e.target === ref.current) close(); }}>
    <div className="modal-body">
      <header className="row"><h2>{title}</h2><button className="icon" type="button" onClick={close} aria-label="關閉"><X/></button></header>
      {children}
    </div>
  </dialog>;
}

export function FlatLay({ ids, select, remove }: {
  ids: number[]; select?: (key: Category) => void; remove?: (id: number) => void;
}) {
  const { items } = useCloset();
  const picked = items.filter(i => ids.includes(i.id));
  return <div className="flatlay">
    {slots.map(key => {
      const item = picked.find(i => i.category === key);
      const image = item && <img src={item.image} alt={item.name} />;
      return <div key={key} className={`slot ${key}`}>
        {select ? <>
          <button className="place" aria-label={`挑選${categories[key]}`} title={item?.name} onClick={() => select(key)}>
            {image || <span><Plus size={17}/>{categories[key]}</span>}
          </button>
          {item && remove && <button className="remove" aria-label={`取下${item.name}`} onClick={() => remove(item.id)}><X size={13}/></button>}
        </> : image}
      </div>;
    })}
  </div>;
}
