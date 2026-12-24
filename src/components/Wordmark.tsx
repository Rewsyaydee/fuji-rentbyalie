export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-display text-[1.4rem] leading-none tracking-[-0.01em] md:text-[1.5rem] ${className}`}
    >
      Fuji<span className="italic">.</span>rentbyAlie
    </span>
  );
}
