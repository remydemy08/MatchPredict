
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "emerald",
}) {
  const colors = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-800">
            {value ?? 0}
          </h2>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${colors[color] || colors.emerald}`}>
          {Icon && <Icon size={23} />}
        </div>
      </div>
    </div>
  );
}
