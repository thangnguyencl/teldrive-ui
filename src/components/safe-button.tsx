import {
  forwardRef,
  memo,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import clsx from "clsx";

/**
 * SafeButton is a native <button> with a real onClick handler.
 *
 * Why not @tw-material/react Button? Its onPress goes through
 * @nextui-org/use-aria-button, which on Chrome Android (type="button" +
 * Android) intentionally drops the onClick handler. On touch devices that
 * makes buttons appear dead ("bấm không có phản hồi"). A native onClick works
 * on every platform and also gives us a proper 44px touch target.
 */
export type SafeButtonVariant = "filled" | "filledTonal" | "text" | "elevated";

export interface SafeButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  variant?: SafeButtonVariant;
  startContent?: ReactNode;
  endContent?: ReactNode;
  isLoading?: boolean;
  isIconOnly?: boolean;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  /**
   * Compatibility with @tw-material/react trigger components
   * (DropdownTrigger/PopoverTrigger inject `onPress` into the child when the
   * child is their Button; because SafeButton renders a native button they
   * may pass onPress instead of onClick).
   */
  onPress?: (e?: unknown) => void;
}

const variantClasses: Record<SafeButtonVariant, string> = {
  filled: "bg-primary text-on-primary hover:bg-primary/90 data-[pressed=true]:bg-primary/80",
  filledTonal:
    "bg-secondary-container text-on-secondary-container hover:bg-secondary-container/90 data-[pressed=true]:bg-secondary-container/80",
  text: "bg-transparent text-primary hover:bg-on-surface/5 data-[pressed=true]:bg-on-surface/10",
  elevated:
    "bg-surface-container-high text-on-surface shadow-sm hover:bg-surface-container-highest",
};

export const SafeButton = memo(
  forwardRef<HTMLButtonElement, SafeButtonProps>(function SafeButton(
    {
      children,
      className,
      variant = "filledTonal",
      startContent,
      endContent,
      isLoading = false,
      isIconOnly = false,
      disabled,
      onClick,
      onPress,
      type = "button",
      ...rest
    },
    ref,
  ) {
    const isDisabled = disabled || isLoading;
    const { style, ...domProps } = rest;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
          onPress?.(e);
        }}
        className={clsx(
          "inline-flex items-center justify-center gap-2 rounded-full font-medium select-none",
          "min-h-11 touch-manipulation cursor-pointer transition-colors duration-150",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
          "active:scale-[0.98]",
          isIconOnly ? "size-11 min-w-11 p-0" : "px-5 py-2.5 text-label-large",
          variantClasses[variant],
          className,
        )}
        {...domProps}
        style={{ WebkitTapHighlightColor: "transparent", ...style }}
      >
        {isLoading ? (
          <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent shrink-0" />
        ) : (
          startContent
        )}
        {children}
        {!isLoading && endContent}
      </button>
    );
  }),
);
