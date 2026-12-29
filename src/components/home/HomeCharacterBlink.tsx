import type { CSSProperties } from "react";
import { characterEyes } from "./characterEyes";
import styles from "./HomeCharacterBlink.module.css";

export default function HomeCharacterBlink({ src }: { src: string }) {
  const eyes = characterEyes[src];
  if (!eyes) return null;

  return (
    <span
      className={`${styles.layer} ${/\/(shinmi-outdoor|eulmi-idle)\.webp$/.test(src) ? styles.sheep : ""}`}
      aria-hidden="true"
      style={{ maskImage: `url("${src}")` }}
    >
      {eyes.map((eye, index) => (
        <span
          key={index}
          className={styles.eye}
          style={{
            left: `${eye.x}%`,
            top: `${eye.y}%`,
            width: `${eye.width}%`,
            height: `${eye.height}%`,
            "--eyelid-top": eye.top,
            "--eyelid-bottom": eye.bottom,
          } as CSSProperties}
        />
      ))}
    </span>
  );
}
