import { full_name } from "@/shared/utils/formatters";
import { Avatar } from "./avatar";
import styles from "./person_cell.module.css";

export function PersonCell({ person }: { person: { id: number; first_name: string; last_name: string; avatar_version: string | null } }) {
  const name = full_name(person);
  return (
    <span className={styles.person} title={name}>
      <Avatar person={person} />
      <span className={styles.name}>{name}</span>
    </span>
  );
}
