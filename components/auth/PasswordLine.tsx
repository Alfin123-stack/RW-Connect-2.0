"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { FieldLine } from "../ui/FieldLine";

type Props = Omit<React.ComponentProps<typeof FieldLine>, "type" | "right">;

/** Kolom password dengan tombol lihat/sembunyikan. */
export function PasswordLine(props: Props) {
  const [show, setShow] = useState(false);
  return (
    <FieldLine
      {...props}
      type={show ? "text" : "password"}
      right={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Sembunyikan password" : "Lihat password"}
          aria-pressed={show}
          className="grid h-10 w-10 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-900/5 hover:text-slate-900">
          {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      }
    />
  );
}
