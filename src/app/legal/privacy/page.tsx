export default function PrivacyPage() {
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "语宠闯关";

  return (
    <article className="space-y-4 text-xs leading-relaxed text-[#4A3B33]">
      <header className="border-b border-[#EFE3D0] pb-3">
        <h1 className="font-game-display text-2xl font-black text-[#2C221E]">
          《{appName}》隐私政策
        </h1>
        <p className="mt-1 text-[11px] font-bold text-[#8B766A]">
          更新日期：2026 年 12 月 · 遵循最小必要与透明可控原则
        </p>
      </header>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">一、我们收集的信息</h2>
        <ul className="list-disc space-y-1 pl-4">
          <li>账号凭证信息：您主动填写的邮箱地址、昵称及经单向加密（bcrypt）保存的密码摘要；</li>
          <li>学习与交互记录：所选课程、闯关星级、单词复习进度（FSRS 参数）、错词记录与学习时长；</li>
          <li>语音跟读音频：仅在您主动点击麦克风跟读挑战时临时上传用于发音比对，评测完成后立即删除临时音频文件，不用于训练或对外分发；</li>
          <li>会员核销记录：VIP 兑换码批次与到期时间，用于提供并校验会员权益。</li>
        </ul>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">二、Cookie 与本地存储</h2>
        <p>
          我们使用 HttpOnly 会话 Cookie（`yc_session`）维持登录状态，并在浏览器本地存储（`localStorage`）中保存音效开关、语音语言、护眼提醒时长及当日延时状态，不会用于跨站广告追踪。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">三、数据导出、更正与删除</h2>
        <p>
          您可随时在个人中心「账号安全与数据」导出 JSON 格式学习备份、修改密码或一键注销账号。账号注销后，数据库中的个人资料与学习进度将被彻底清除。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">四、信息安全与共享边界</h2>
        <p>
          我们不会向任何第三方出售或出租您的个人信息。仅在语音合成（TTS）或合规基础设施必要范围内处理脱敏请求，且严禁在接口日志中记录明文密码或敏感密钥。
        </p>
      </section>
    </article>
  );
}
