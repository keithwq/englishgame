// 手绘绘本风灵狐角色图（含透明通道抠图，外层容器控制待机/施法/受击/倒下动画）。
import { withBasePath } from "@/lib/basePath";

export default function PetFox() {
  return (
    <img
      src={withBasePath("/game-art/pet-fox.png")}
      alt="灵狐"
      width={512}
      height={512}
      decoding="async"
      draggable={false}
      className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
    />
  );
}
