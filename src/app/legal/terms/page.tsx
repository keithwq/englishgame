export default function TermsPage() {
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "语宠闯关";

  return (
    <article className="space-y-4 text-xs leading-relaxed text-[#4A3B33]">
      <header className="border-b border-[#EFE3D0] pb-3">
        <h1 className="font-game-display text-2xl font-black text-[#2C221E]">
          《{appName}》用户服务协议
        </h1>
        <p className="mt-1 text-[11px] font-bold text-[#8B766A]">
          更新日期：2026 年 12 月 · 适用于中国大陆地区注册与试用用户
        </p>
      </header>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">一、服务内容与定位</h2>
        <p>
          {appName}是一款面向全年龄段学习者的英语词汇记忆与语境闯关学习产品，提供分龄剧情关卡、FSRS 间隔重复复习、语音跟读辅助与家长学习简报等功能。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">二、账号注册、试玩与绑定</h2>
        <p>
          您可以通过游客试玩快速体验基础关卡，或使用邮箱注册正式账号。在游客模式下绑定邮箱注册时，系统将把既有学习进度、金币与语灵伙伴迁移至您的正式账号下。请妥善保管登录密码，勿将账号出借或用于自动化恶意刷取接口资源。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">三、VIP 权益与邀请兑换码说明</h2>
        <p>
          首批创始体验阶段，我们通过官方发放的限时 VIP 兑换码为您提供全学段词库与稀有语灵体验权益。限时 VIP 到期后将自动平滑回退为基础免费版，您已积累的单词掌握记录、星级与解锁进度不会被清除。VIP 兑换码严禁倒卖、恶意刷取或用于商业转售。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">四、未成年人健康用眼与监护人提示</h2>
        <p>
          我们鼓励监护人在「设置」或「人物志」中开启每日护眼时长提醒（15 / 20 / 30 分钟），合理安排儿童单日学习时长。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">五、账号修改与注销</h2>
        <p>
          您可随时在「人物志 → 账号安全与数据」中导出学习备份、修改登录密码或申请一键注销账号。注销一旦确认，系统将永久删除您的账号及全部关联学习记录且不可恢复。
        </p>
      </section>
    </article>
  );
}
