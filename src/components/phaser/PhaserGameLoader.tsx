"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { withBasePath } from "@/lib/basePath";
import type PhaserGameClientType from "./PhaserGameClient";

const PhaserGameClient = dynamic(() => import("./PhaserGameClient"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-[#14102d] text-white">
      <div className="h-24 w-24 animate-float">
        <img src={withBasePath("/game-art/v9/pet-fox.png")} alt="语灵" className="h-full w-full object-contain" />
      </div>
      <p className="mt-3 text-sm font-black text-amber-200">正在唤醒游戏世界…</p>
    </div>
  ),
});

export default function PhaserGameLoader(props: ComponentProps<typeof PhaserGameClientType>) {
  return <PhaserGameClient {...props} />;
}
