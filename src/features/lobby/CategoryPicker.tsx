import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import type { QuizCategory } from "@/lib/api/lobby";

interface CategoryPickerProps {
  categories: QuizCategory[];
  loading: boolean;
  selected: string | null;
  onPick: (category: QuizCategory) => void;
  /** A short note beside a category, such as "Zara is strong here". */
  note?: (category: QuizCategory) => string | undefined;
}

/** Choosing the category, the same against a person or an AI player. */
const CategoryPicker = ({ categories, loading, selected, onPick, note }: CategoryPickerProps) => {
  const [search, setSearch] = useState("");
  const visible = categories.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="lb-part">
      <div className="top">
        <h3>Pick a category</h3>
        {categories.length > 10 && (
          <label className="lb-field">
            <Search className="w-4 h-4" />
            <input type="search" placeholder="Search" aria-label="Search categories" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        )}
      </div>
      {loading ? (
        <p className="sub flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading categories</p>
      ) : visible.length === 0 ? (
        <p className="sub">{search ? `No categories match "${search}".` : "No categories to show. Close this and try again."}</p>
      ) : (
        <div className="lb-chips">
          {visible.map((c) => {
            const extra = note?.(c);
            return (
              <button key={c.id} className="lb-chip" aria-pressed={selected === c.id} onClick={() => onPick(c)}>
                {c.name}
                {extra && <small>{extra}</small>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CategoryPicker;
