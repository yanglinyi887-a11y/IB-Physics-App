import { useState } from "react"

const ALL_ITEMS = [
  // === P0 体验致命伤 ===
  { id: 1, tier: "P0", cat: "核心体验", task: "总览仪表盘", desc: "环形进度图+雷达图+预估完成天数", status: "pending" },
  { id: 2, tier: "P0", cat: "核心体验", task: "修复 AI Review 内容消失", desc: "reviewSection → saveSection 竞态条件", status: "pending" },
  { id: 3, tier: "P0", cat: "核心体验", task: "加载骨架屏", desc: "AI Review 时 shimmer 骨架+逐个 criteria 亮起", status: "pending" },
  { id: 4, tier: "P0", cat: "核心体验", task: "移动端适配", desc: "sidebar→底部tab bar, chat→全屏overlay", status: "pending" },

  // === P1 UI/UX 设计升级 ===
  { id: 5, tier: "P1", cat: "UI/UX", task: "评分反馈动画", desc: "环形分数条+彩色criteria tag+扣分点弹出", status: "pending" },
  { id: 6, tier: "P1", cat: "UI/UX", task: "AI Coach 红点通知", desc: "未读消息红点+动画脉冲", status: "pending" },
  { id: 7, tier: "P1", cat: "UI/UX", task: "侧边目录树导航", desc: "已完成打✅+AI评分色标(绿/黄/红)", status: "pending" },
  { id: 8, tier: "P1", cat: "UI/UX", task: "分块编辑器", desc: "每prompt独立可编辑块+上方guide+下方内容", status: "pending" },
  { id: 9, tier: "P1", cat: "UI/UX", task: "提交完成动效", desc: "checkmark弹跳+celebrate粒子", status: "pending" },
  { id: 10, tier: "P1", cat: "UI/UX", task: "Settings 卡片化", desc: "Provider卡片选择+已连接绿灯", status: "pending" },

  // === P1 内容/功能增强 ===
  { id: 11, tier: "P1", cat: "内容功能", task: "Rubric 评分标准视图", desc: "展示每项评分标准详情", status: "pending" },
  { id: 12, tier: "P1", cat: "内容功能", task: "范例对照", desc: "预制/AI生成7分范例供对比", status: "pending" },
  { id: 13, tier: "P1", cat: "内容功能", task: "实时词数统计", desc: "每个section实时显示词数", status: "pending" },
  { id: 14, tier: "P1", cat: "内容功能", task: "公式编辑器", desc: "集成KaTeX/MathJax公式输入", status: "pending" },
  { id: 15, tier: "P1", cat: "内容功能", task: "数据录入工具", desc: "Section2可编辑表格替代JSON", status: "pending" },
  { id: 16, tier: "P1", cat: "内容功能", task: "版本历史", desc: "Supabase存version history防丢失", status: "pending" },
  { id: 17, tier: "P1", cat: "内容功能", task: "完成检查清单", desc: "一眼看到什么做了/没做", status: "pending" },
  { id: 18, tier: "P1", cat: "内容功能", task: "PDF 预览导出", desc: "渲染最终成品PDF", status: "pending" },

  // === P2 AI 深度升级 ===
  { id: 19, tier: "P2", cat: "AI 功能", task: "边写边评", desc: "每写完一段自动mini-feedback", status: "pending" },
  { id: 20, tier: "P2", cat: "AI 功能", task: "对比范例 AI", desc: "把我的和7分范例对比,告诉我差在哪", status: "pending" },
  { id: 21, tier: "P2", cat: "AI 功能", task: "口语答辩练习", desc: "模拟IB IA口试,AI提问你回答", status: "pending" },
  { id: 22, tier: "P2", cat: "AI 功能", task: "实验设置图生成", desc: "根据equipment list生成装置示意图", status: "pending" },
  { id: 23, tier: "P2", cat: "AI 功能", task: "论文智能推荐", desc: "自动推荐相关论文不需手动搜", status: "pending" },
  { id: 24, tier: "P2", cat: "AI 功能", task: "个性化AI语气", desc: "利用onboarding数据调整反馈风格", status: "pending" },

  // === P2 导航/信息架构 ===
  { id: 25, tier: "P2", cat: "导航架构", task: "面包屑导航", desc: "顶部显示当前Stage→Step", status: "pending" },
  { id: 26, tier: "P2", cat: "导航架构", task: "Quick Jump (Cmd+K)", desc: "搜索跳转任意section", status: "pending" },
  { id: 27, tier: "P2", cat: "导航架构", task: "侧边栏图标优化", desc: "收折后显emoji/stage数字,hover展开", status: "pending" },
  { id: 28, tier: "P2", cat: "导航架构", task: "全局进度条常驻", desc: "Layout顶部固定一条细线进度条", status: "pending" },

  // === P3 技术基建 ===
  { id: 29, tier: "P3", cat: "技术基建", task: "TypeScript 迁移", desc: "JSX→TSX减少运行时错误", status: "pending" },
  { id: 30, tier: "P3", cat: "技术基建", task: "组件测试 (Vitest)", desc: "至少测AI review和save逻辑", status: "pending" },
  { id: 31, tier: "P3", cat: "技术基建", task: "Error Boundary", desc: "AI/DB挂了不白屏", status: "pending" },
  { id: 32, tier: "P3", cat: "技术基建", task: "PWA 离线支持", desc: "安装到桌面,离线也能写", status: "pending" },
]

const TIER_COLORS = { P0: "bg-red-500/10 border-red-500/30 text-red-400", P1: "bg-amber-500/10 border-amber-500/30 text-amber-400", P2: "bg-blue-500/10 border-blue-500/30 text-blue-400", P3: "bg-zinc-500/10 border-zinc-500/30 text-zinc-400" }

export default function ProgressTracker() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(() => {
    try { const s = localStorage.getItem("progress_tracker"); if (s) return JSON.parse(s) } catch {}
    return ALL_ITEMS
  })

  const completed = items.filter(i => i.status === "done").length
  const pct = Math.round((completed / 32) * 100)

  function toggleDone(id) {
    const next = items.map(i => i.id === id ? { ...i, status: i.status === "done" ? "pending" : "done" } : i)
    setItems(next)
    localStorage.setItem("progress_tracker", JSON.stringify(next))
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed top-3 right-3 z-50 flex items-center gap-2 px-3 py-1.5 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 hover:border-zinc-500 rounded-full text-xs text-zinc-300 transition-all cursor-pointer shadow-lg"
      >
        <span className="text-[10px] font-bold text-blue-400">{completed}/32</span>
        <div className="w-12 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: pct + "%" }} />
        </div>
        <span className="text-[10px] text-zinc-500">{pct}%</span>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-[420px] h-full bg-zinc-950 border-l border-zinc-800 overflow-y-auto shadow-2xl"
      >
        <div className="sticky top-0 bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-800 p-4 z-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-zinc-200">📋 改进进度追踪</h2>
            <button onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-300 text-lg cursor-pointer">✕</button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-700" style={{ width: pct + "%" }} />
            </div>
            <span className="text-xs font-bold text-zinc-300 whitespace-nowrap">{completed}/32 · {pct}%</span>
          </div>
          <div className="flex gap-3 mt-2 text-[10px]">
            {["P0","P1","P2","P3"].map(t => {
              const done = items.filter(i => i.tier === t && i.status === "done").length
              const total = items.filter(i => i.tier === t).length
              return <span key={t} className={"px-1.5 py-0.5 rounded border " + TIER_COLORS[t]}>{t}: {done}/{total}</span>
            })}
          </div>
        </div>

        <div className="p-3 space-y-4">
          {["P0","P1","P2","P3"].map(tier => (
            <div key={tier}>
              <h3 className={"text-[11px] font-semibold mb-2 px-1 " + (tier === "P0" ? "text-red-400" : tier === "P1" ? "text-amber-400" : tier === "P2" ? "text-blue-400" : "text-zinc-400")}>
                {tier === "P0" ? "🔥 P0 · 体验致命伤" : tier === "P1" ? "⚡ P1 · 核心升级" : tier === "P2" ? "🚀 P2 · 深度增强" : "🛠 P3 · 技术基建"}
              </h3>
              <div className="space-y-0.5">
                {items.filter(i => i.tier === tier).map(item => (
                  <button
                    key={item.id}
                    onClick={() => toggleDone(item.id)}
                    className={"w-full text-left px-2.5 py-2 rounded-lg flex items-start gap-2.5 transition-all cursor-pointer " + (item.status === "done" ? "bg-emerald-500/5 border border-emerald-500/10 opacity-70" : "hover:bg-zinc-800/50 border border-transparent")}
                  >
                    <span className={"mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center text-[10px] shrink-0 " + (item.status === "done" ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "border-zinc-600 text-transparent")}>
                      {item.status === "done" ? "✓" : ""}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={"text-xs font-medium " + (item.status === "done" ? "text-zinc-500 line-through" : "text-zinc-200")}>{item.task}</span>
                        <span className={"text-[9px] px-1 rounded border shrink-0 " + TIER_COLORS[item.tier]}>{item.cat}</span>
                      </div>
                      <p className={"text-[11px] mt-0.5 " + (item.status === "done" ? "text-zinc-600" : "text-zinc-500")}>{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
