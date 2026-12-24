import { TypeMark } from "./marks";
import { TYPES, type TypeId } from "./model";
import "./types.css";

/** The type of game, stamped between the two players at the top of a challenge window. */
const TypeBadge = ({ type }: { type: TypeId }) => (
  <span className="gt-badge" data-type={type} key={type}>
    <TypeMark type={type} size={26} />
    <span>{TYPES[type].name}</span>
  </span>
);

export default TypeBadge;
