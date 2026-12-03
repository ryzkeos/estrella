import Link from "next/link";
import { APP_NAME } from "@/config/constants";
import { LogoMark } from "./logo_mark";
import styles from "./logo.module.css";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className={styles.logo} aria-label={`${APP_NAME} Home`}>
      <LogoMark />
      <span className={styles.name}>{APP_NAME}</span>
    </Link>
  );
}
