import Image from "next/image";
import { useEffect, useRef } from "react";
import HomeCharacterBlink from "../home/HomeCharacterBlink";
import styles from "./FriendEffects.module.css";

const shinmi = "/image/home/shinmi-outdoor.webp";

export default function FriendEffects() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = layer.current;
    if (!element) return;

    let inView = true;
    const update = () => {
      element.dataset.paused = String(document.hidden || !inView);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div ref={layer} className={styles.effects}>
      <div className={styles.hearts} aria-hidden="true">
        <span className={styles.glow} />
        {["upperLeft", "lowerRight", "upperRight", "lowerLeft", "tinyLeft", "tinyRight"].map((position) => (
          <Image
            key={position}
            className={`${styles.heart} ${styles[position]}`}
            src="/image/friends/milky-heart.webp"
            alt=""
            width={144}
            height={144}
            loading="eager"
            unoptimized
            draggable={false}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute bottom-[1%] left-1/2 h-[6%] w-[54%] -translate-x-1/2 rounded-full bg-[#995930]/25 blur-[0.7cqw]"
      />
      <Image
        src={shinmi}
        alt="신미 캐릭터"
        width={1254}
        height={1254}
        unoptimized
        loading="eager"
        draggable={false}
        className="relative size-full object-contain"
      />
      <HomeCharacterBlink src={shinmi} />
    </div>
  );
}
