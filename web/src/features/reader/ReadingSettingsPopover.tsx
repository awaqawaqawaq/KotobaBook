import { SlidersHorizontal } from "lucide-react";
import { Overlay } from "../../components/ui/Overlay";
import { SwitchRow } from "../../components/ui/Switch";
import type { ReadingPreferences } from "../../lib/preferences";
import { ReadingThemePicker } from "./ReadingThemePicker";

export function ReadingSettingsPopover({
  preferences,
  onChange,
}: {
  preferences: ReadingPreferences;
  onChange: (next: ReadingPreferences) => void;
}) {
  return (
    <Overlay
      title="阅读设置"
      label="打开阅读设置"
      widthClass="w-[370px]"
      size="sm"
      className="lf-toolbar-action"
      trigger={
        <>
          <SlidersHorizontal size={14.5} aria-hidden="true" />
          <span className="hidden sm:inline">阅读设置</span>
        </>
      }
    >
      {() => (
        <div className="space-y-4">
          <div className="divide-y divide-[var(--lf-border)]">
            <SwitchRow
              id="setting-ruby"
              label="显示振假名"
              checked={preferences.ruby}
              onCheckedChange={(ruby) => onChange({ ...preferences, ruby })}
            />
            <SwitchRow
              id="setting-translation"
              label="显示中文译文"
              checked={preferences.translation}
              onCheckedChange={(translation) =>
                onChange({ ...preferences, translation })
              }
            />
            <SwitchRow
              id="setting-large"
              label="放大正文字号"
              checked={preferences.large}
              onCheckedChange={(large) => onChange({ ...preferences, large })}
            />
            <SwitchRow
              id="setting-hover"
              label="悬停自动查词"
              description="关闭后需点击词条才打开释义"
              checked={preferences.hoverLookup}
              onCheckedChange={(hoverLookup) =>
                onChange({ ...preferences, hoverLookup })
              }
            />
          </div>

          <div className="pt-2 border-t border-[var(--lf-border)] space-y-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
              阅读配色
            </div>
            <ReadingThemePicker
              value={preferences.theme}
              onChange={(theme) => onChange({ ...preferences, theme })}
            />
          </div>
        </div>
      )}
    </Overlay>
  );
}
