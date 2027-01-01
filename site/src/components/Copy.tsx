import { Button, type ButtonProps } from "as-one";
import { useEffect, useRef, useState } from "react";

/** Copies, and says so for a moment. */
export function Copy({ text, children = "Copy", ...rest }: { text: string; children?: string } & Pick<ButtonProps, "weight" | "size" | "className" | "aria-label">) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      {...rest}
      status={done ? "done" : "idle"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          return;
        }
        setDone(true);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Copied" : children}
    </Button>
  );
}
