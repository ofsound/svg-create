import { Circle, Edit3, Hand, Hexagon, MousePointer2, PenTool, Slash, Sparkles, Square, Star, Type, Waypoints } from "lucide-react";
import type { Tool } from "../types";
import { useStudio } from "../store";

const tools: { id: Tool; label: string; key: string; icon: typeof MousePointer2 }[] = [
  { id: "select", label: "Select", key: "V", icon: MousePointer2 },
  { id: "node", label: "Node edit", key: "A", icon: Waypoints },
  { id: "pen", label: "Pen", key: "P", icon: PenTool },
  { id: "pencil", label: "Pencil", key: "N", icon: Edit3 },
  { id: "line", label: "Line", key: "L", icon: Slash },
  { id: "rectangle", label: "Rectangle", key: "R", icon: Square },
  { id: "ellipse", label: "Ellipse", key: "E", icon: Circle },
  { id: "polygon", label: "Polygon", key: "Y", icon: Hexagon },
  { id: "star", label: "Star", key: "S", icon: Star },
  { id: "text", label: "Text", key: "T", icon: Type },
  { id: "hand", label: "Hand", key: "H", icon: Hand },
];

export function Toolbar() {
  const tool = useStudio((state) => state.tool);
  const setTool = useStudio((state) => state.setTool);
  return <aside className="toolbar" aria-label="Drawing tools">
    <div className="tool-mark"><Sparkles size={17}/></div>
    {tools.map((item) => <button key={item.id} className={tool === item.id ? "tool active" : "tool"} onClick={() => setTool(item.id)} title={`${item.label} (${item.key})`} aria-label={item.label}>
      <item.icon size={18}/><span className="tool-key">{item.key}</span>
    </button>)}
  </aside>;
}
