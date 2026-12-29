import type { ReactNode } from "react";

type PopupProps = {
  layerClassName: string;
  backdropClassName: string;
  panelClassName: string;
  onClose: () => void;
  showCloseButton?: boolean;
  children: ReactNode;
};

export default function Popup({
  layerClassName,
  backdropClassName,
  panelClassName,
  onClose,
  showCloseButton = false,
  children,
}: PopupProps) {
  return (
    <div className={`fixed inset-0 flex items-center justify-center px-5 ${layerClassName}`}>
      <div onClick={onClose} className={`absolute inset-0 ${backdropClassName}`} />
      <div className={`relative z-10 w-full ${panelClassName}`}>
        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-3 text-[20px] text-[#AAA5B8]"
          >
            ×
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
