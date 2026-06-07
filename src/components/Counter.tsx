import { useInView } from "@/hooks/use-in-view";
import { useCounter } from "@/hooks/use-counter";

interface CounterProps {
  to: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  className?: string;
  duration?: number;
}

/**
 * Number that counts up the first time it enters the viewport.
 * Wraps useCounter + useInView so callers don't have to thread refs.
 */
export const Counter = ({
  to,
  suffix,
  prefix,
  decimals = 0,
  className,
  duration = 1400,
}: CounterProps) => {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const value = useCounter({ to, start: inView, duration, decimals });
  return (
    <span ref={ref} className={className}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
};
