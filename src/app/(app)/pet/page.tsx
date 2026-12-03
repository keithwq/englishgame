import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ensurePet, petExpForLevel } from "@/lib/gamification";
import { PET_SPECIES } from "@/lib/constants";
import FeedButton from "@/components/FeedButton";

export default async function PetPage() {
  const user = (await getCurrentUser())!;
  const pet = await ensurePet(user.id);
  const species = PET_SPECIES.find((s) => s.key === pet.species) ?? PET_SPECIES[0];
  const expNeed = petExpForLevel(pet.level);
  const moodColor = pet.mood >= 60 ? "from-mint-400 to-mint-600" : pet.mood >= 30 ? "from-brand-400 to-brand-600" : "from-red-400 to-red-500";

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink">我的萌宠</h1>

      <div className="rounded-3xl bg-gradient-to-br from-brand-100 to-cream p-6 text-center shadow-sm ring-1 ring-black/5">
        <div className="text-8xl animate-float">{species.emoji}</div>
        <div className="mt-2 flex items-center justify-center gap-2">
          <span className="text-xl font-extrabold text-ink">{pet.name}</span>
          <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">Lv.{pet.level}</span>
        </div>
        <p className="text-xs text-ink-soft">学习赚金币，喂食让它变强 💪</p>
      </div>

      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <Bar label="心情" value={pet.mood} max={100} suffix="" gradient={moodColor} emoji="😊" />
        <Bar label="经验" value={pet.exp} max={expNeed} suffix={`/ ${expNeed}`} gradient="from-brand-400 to-brand-600" emoji="⭐" />
        <div className="grid grid-cols-3 gap-2 pt-1 text-center">
          <Stat label="等级" value={pet.level} />
          <Stat label="心情" value={`${pet.mood}/100`} />
          <Stat label="金币" value={user.coins} />
        </div>
      </div>

      <FeedButton />

      <Link href="/courses" className="block rounded-2xl bg-white p-4 text-center font-bold text-ink shadow-sm ring-1 ring-black/5 active:scale-95">
        📚 去学习赚金币 →
      </Link>
    </div>
  );
}

function Bar({ label, value, max, suffix, gradient, emoji }: { label: string; value: number; max: number; suffix: string; gradient: string; emoji: string }) {
  const pct = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold text-ink">{emoji} {label}</span>
        <span className="text-ink-soft">{value}{suffix}</span>
      </div>
      <div className="mt-1 h-3 overflow-hidden rounded-full bg-black/10">
        <div className={`h-full rounded-full bg-gradient-to-r ${gradient}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-cream/60 py-2">
      <div className="text-lg font-black text-ink">{value}</div>
      <div className="text-[11px] text-ink-soft">{label}</div>
    </div>
  );
}
