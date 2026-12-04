import { FaBullhorn, FaCode, FaFilm, FaLaptopCode, FaPalette, FaPenNib, FaSearch, FaWordpress } from "react-icons/fa";

const ITEMS = [
  { icon: <FaCode />, label: "Web Development" },
  { icon: <FaPalette />, label: "Graphic Design" },
  { icon: <FaPenNib />, label: "Content Writing" },
  { icon: <FaBullhorn />, label: "Social Media Marketing" },
  { icon: <FaSearch />, label: "SEO" },
  { icon: <FaFilm />, label: "Video Editing" },
  { icon: <FaWordpress />, label: "WordPress" },
  { icon: <FaLaptopCode />, label: "React & Node.js" },
];

/** Endlessly scrolling strip of popular categories (decorative). */
export default function SkillsMarquee() {
  // The list is rendered twice so the loop is seamless.
  const loop = [...ITEMS, ...ITEMS];
  return (
    <div className="relative bg-white border-y border-slate-100 py-5 overflow-hidden marquee-mask">
      <div className="marquee-track">
        {loop.map((item, i) => (
          <span
            key={i}
            aria-hidden={i >= ITEMS.length}
            className="flex items-center gap-2.5 shrink-0 mr-4 px-5 py-2.5 rounded-full border border-slate-200 bg-slate-50 text-sm font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
          >
            <span className="text-indigo-500">{item.icon}</span>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
