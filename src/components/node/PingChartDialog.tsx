import { t } from "@/i18n";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import "uplot/dist/uPlot.min.css";
import { PingChart } from "@/components/instance/PingChart";
import { buildPingTimeRangeOptions } from "@/components/instance/chartShared";
import { useAuth } from "@/hooks/useAuth";
import { ANONYMOUS_MAX_HISTORY_HOURS } from "@/services/api";

// 与详情页 Ping 页签同一套口径：默认 1 小时，未登录访客最长 24 小时，登录后最长 7 天。
const DEFAULT_PING_HOURS = 1;
const MAX_HISTORY_HOURS = 168;

/**
 * 首页卡片点延迟区弹出的 Ping 图表（复用详情页 PingChart 本体）。
 * 只在打开时挂载：关掉即卸载，历史查询随之停掉，不在首页常驻。
 */
export function PingChartDialog({
  uuid,
  nodeName,
  open,
  onClose,
}: {
  uuid: string;
  nodeName: string;
  open: boolean;
  onClose: () => void;
}) {
  const { data: me } = useAuth();
  const [pingHours, setPingHours] = useState(DEFAULT_PING_HOURS);
  const maxHistoryHours = me?.logged_in
    ? MAX_HISTORY_HOURS
    : ANONYMOUS_MAX_HISTORY_HOURS;
  const pingRanges = useMemo(
    () => buildPingTimeRangeOptions(maxHistoryHours),
    [maxHistoryHours],
  );

  useEffect(() => {
    if (!pingRanges.some((range) => range.value === pingHours)) {
      setPingHours(
        pingRanges.find((range) => range.value === DEFAULT_PING_HOURS)?.value ??
          pingRanges[0]?.value ??
          DEFAULT_PING_HOURS,
      );
    }
  }, [pingHours, pingRanges]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="ping-dialog-overlay" onClick={onClose}>
      <div
        className="ping-dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`${nodeName} · ${t("ping.chartTitle")}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ping-dialog-head">
          <span className="ping-dialog-title" title={nodeName}>
            {nodeName}
          </span>
          <button
            type="button"
            className="ping-dialog-close"
            aria-label={t("common.close")}
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>
        <div className="ping-dialog-ranges">
          <div className="instance-segmented is-scrollable">
            {pingRanges.map((range) => (
              <button
                key={range.value}
                type="button"
                data-active={pingHours === range.value ? "true" : "false"}
                aria-pressed={pingHours === range.value}
                onClick={() => setPingHours(range.value)}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
        <PingChart uuid={uuid} hours={pingHours} active={open} />
        <div className="ping-dialog-foot">
          <Link
            to={`/server/${encodeURIComponent(uuid)}`}
            className="ping-dialog-detail-link"
            onClick={onClose}
          >
            {t("common.viewDetails")}
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
