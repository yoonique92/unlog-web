import styles from "./HomeFortuneDraw.module.css";

type HomeCharacterDialogueProps = {
  nickname: string;
  dialogue: string;
  typedDialogue: string;
};

export default function HomeCharacterDialogue({
  nickname,
  dialogue,
  typedDialogue,
}: HomeCharacterDialogueProps) {
  return (
    <div className={styles.dialogue} aria-label={dialogue}>
      {nickname && <span className={styles.nickname}>{nickname}</span>}
      <div className={styles.dialogueText} aria-hidden="true">
        <span className={styles.dialogueMeasure}>{dialogue}</span>
        <span>{typedDialogue || "\u00a0"}</span>
      </div>
    </div>
  );
}
