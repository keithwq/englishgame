export default function ChildrenPrivacyPage() {
  const appName = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "语宠闯关";

  return (
    <article className="space-y-4 text-xs leading-relaxed text-[#4A3B33]">
      <header className="border-b border-[#EFE3D0] pb-3">
        <h1 className="font-game-display text-2xl font-black text-[#2C221E]">
          《{appName}》儿童个人信息保护规则与家长须知
        </h1>
        <p className="mt-1 text-[11px] font-bold text-[#8B766A]">
          更新日期：2026 年 12 月 · 请未满 14 周岁用户的监护人仔细阅读
        </p>
      </header>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">一、监护人同意与引导</h2>
        <p>
          若学习者为未满 14 周岁的儿童，请由父母或其他合法监护人代为注册正式账号、阅读并同意本规则及隐私政策后再指导儿童使用。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">二、最小化采集与零广告纯净环境</h2>
        <p>
          我们不强制要求填写真实姓名、身份证号、家庭住址或学校信息；站内不接入第三方商业信息流广告，不向儿童推送诱导性消费弹窗。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">三、家长护眼防沉迷与学习周报</h2>
        <p>
          系统提供「每日护眼提醒」（支持 15 / 20 / 30 分钟档位），当当日累计学习达到设定时长时，会在关卡结算页温和提示休息，并需家长通过简单算术验证方可继续延时，切实保护儿童视力健康。家长也可在「人物志」查看本周学习时长、正确率与失误归因简报。
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-sm font-black text-[#2C221E]">四、监护人查阅、导出与删除权</h2>
        <p>
          监护人可随时通过「人物志 → 账号安全与数据」导出孩子的学习记录、修改登录密码或彻底注销账号，行使查阅、复制与删除全部儿童个人信息的权利。
        </p>
      </section>
    </article>
  );
}
