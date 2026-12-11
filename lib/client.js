/**
 * dsh-prompt-forge-plus — browser half (v0.4).
 *
 * One 28×28 icon in the composer tool row:
 *   click      → optimize the draft and write the result straight back into the
 *                composer (no panel, no extra confirmation);
 *   click again→ regenerate from the original draft, asking the model for a
 *                different structure, and replace the text again;
 *   long press → open a small "tell it what you want" box and regenerate with
 *                that instruction.
 * The toast also reports which Session model and which conversation/project
 * context were used. Context itself is read host-side from the live Session.
 */

window.__ModuleLoader__.load({
  id: "dsh-prompt-forge-plus",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const React = require("react");
    const ReactDOM = require("react-dom");
    const h = React.createElement;
    const { useState, useRef, useEffect, useCallback } = React;

    const SLOT_ID = "dsh-prompt-forge-plus";
    const ENDPOINT = "/prompt-forge-plus/optimize";
    const LONG_PRESS_MS = 550;

    const isZh =
      typeof navigator !== "undefined" &&
      /^zh/i.test(String(navigator.language || "zh"));

    const TEXT = {
      button: isZh ? "优化提示词（点按优化；长按上滑菜单、下滑还原）" : "Enhance prompt (tap to optimize; long press: up menu, down undo)",
      hint: isZh ? "再点换个方向" : "Click again for the next direction",
      gestureMenu: isZh ? "↑ 菜单" : "↑ Menu",
      gestureUndo: isZh ? "↓ 还原" : "↓ Undo",
      undone: isZh ? "已还原优化前的草稿" : "Restored the draft from before the rewrite",
      noUndo: isZh ? "当前没有可还原的草稿" : "Nothing to restore",
      running: isZh ? "正在优化…" : "Optimizing…",
      done: isZh ? "已优化" : "Optimized",
      skip: isZh ? "这条消息不需要改写，直接发送即可" : "Nothing to rewrite — send it as is",
      failed: isZh ? "优化失败" : "Optimization failed",
      details: isZh ? "详情" : "Details",
      collapse: isZh ? "收起" : "Hide",
      undo: isZh ? "撤销" : "Undo",
      undoHint: isZh ? "还原改写前的草稿" : "restore the draft from before the rewrite",
      close: isZh ? "关闭" : "Close",
      cancel: isZh ? "取消" : "Cancel",
      retry: isZh ? "重试" : "Retry",
      askTitle: isZh ? "单独提要求" : "Add your own instruction",
      askPlaceholder: isZh
        ? "例：再短一点、保留原结构、补上输出格式、按周报口径写"
        : "e.g. shorter, keep the original structure, add an output format",
      askHint: isZh
        ? "会以这条要求重新优化，原稿仍可一键撤销。"
        : "The draft is regenerated with this instruction; undo stays available.",
      generate: isZh ? "重新优化" : "Regenerate",
      diagTitle: isZh ? "缺什么" : "What was missing",
      checksTitle: isZh ? "自动检查" : "Automatic checks",
      questionsTitle: isZh ? "需要你确认" : "Needs your call",
      changes: isZh ? "改动：" : "Changes: ",
      fallback: isZh ? "模型未参与，已用规则骨架" : "Rules-only fallback (no model call)",
      contextTitle: isZh ? "上下文" : "Context",
      modelTitle: isZh ? "模型" : "Model",
      guardTitle: isZh ? "执行约定" : "Execution contract",
      guardNone: isZh ? "未追加：这条指令本身已经够明确" : "None: the request already states it",
      guardMinimal: isZh ? "一行：只允许按默认补缺" : "One line: fill gaps with defaults",
      guardStandard: isZh ? "轻量：复述目标、阻断歧义才问、交付自检" : "Standard: restate, ask blockers only, self-check",
      guardStrict: isZh ? "严格：先列影响范围与回滚，高风险动作需确认" : "Strict: scope/rollback, confirm risky actions",
      guardRepair: isZh ? "返工：点名改哪份、只动被指出的部分、逐条对回依据" : "Repair: name the target, touch nothing else, diff against the rule",
      noContext: isZh ? "未读到会话 / 项目上下文" : "No session or project context",
      sessionModel: isZh ? "会话同款" : "session model",
      modelMismatch: isZh ? "会话模型不可用，已回退" : "session model unavailable; fell back",
      requestedWas: isZh ? "会话选择的是" : "session selected",
      projectTag: isZh ? "项目" : "project",
      turnsUnit: isZh ? " 条对话" : " turns",
      chars: isZh ? "字" : "chars",
      netErr: isZh ? "无法连接增强服务" : "Cannot reach the enhancer",
      emptyResult: isZh ? "没有可写入的结果" : "Nothing to write",
      refreshNote: isZh
        ? "换一种组织顺序和措辞，信息量与约束不变，不要照搬上一版"
        : "Use a different structure and wording; keep the same facts and constraints",
      chips: isZh
        ? ["再短一点", "再详细些", "保留原结构", "更口语"]
        : ["Shorter", "More detail", "Keep structure", "More casual"],
    };

    const CSS = `
.dpf-btn{
  width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;
  border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#666);
  cursor:pointer;font-size:15px;line-height:1;padding:0;touch-action:manipulation;
  user-select:none;-webkit-user-select:none;
  transition:background-color .15s ease,color .15s ease,transform .15s ease;
}
.dpf-btn:hover:not(:disabled){background:color-mix(in srgb,currentColor 12%,transparent);color:var(--dsw-alias-label-primary,#111)}
.dpf-btn:disabled{opacity:.35;cursor:default}
.dpf-btn[data-running="1"]{animation:dpf-breathe 1.1s ease-in-out infinite}
@keyframes dpf-breathe{0%,100%{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1.06)}}
.dpf-hint{
  position:fixed;z-index:2147483000;display:flex;flex-direction:column;gap:4px;
  padding:6px;border-radius:10px;font-size:11.5px;
  background:var(--dsw-alias-bg-module-platform,#fff);color:var(--dsw-alias-label-secondary,#555);
  border:1px solid var(--dsw-alias-border-l2,#ddd);box-shadow:var(--dsw-shadow-lv3,0 8px 24px rgba(0,0,0,.14));
  pointer-events:none;
}
.dpf-hint-row{
  padding:3px 9px;border-radius:6px;white-space:nowrap;
  background:color-mix(in srgb,currentColor 6%,transparent);
}
.dpf-hint-row[data-active="1"]{
  color:var(--dsw-alias-label-primary,#111);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4f8cff) 18%,transparent);
}
.dpf-hint-row[data-off="1"]{opacity:.45}
.dpf-toast{
  position:fixed;z-index:2147483000;right:16px;top:72px;
  width:min(440px,calc(100vw - 32px));
  background:var(--dsw-alias-bg-module-platform,#fff);color:var(--dsw-alias-label-primary,#111);
  border:1px solid var(--dsw-alias-border-l2,#ddd);border-radius:10px;
  box-shadow:var(--dsw-shadow-lv3,0 8px 24px rgba(0,0,0,.14));
  font-size:12.5px;line-height:1.55;overflow:hidden;
}
.dpf-toast{pointer-events:none}
.dpf-toast .dpf-row button,.dpf-detail{pointer-events:auto}
.dpf-row{display:flex;align-items:center;gap:6px;padding:7px 9px}
.dpf-status{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary,#555)}
.dpf-status[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary,#b26a00)}
.dpf-status[data-tone="error"]{color:var(--dsw-alias-state-error-primary,#c02a36)}
.dpf-mini{
  border:none;background:transparent;color:var(--dsw-alias-label-secondary,#666);
  padding:2px 6px;border-radius:6px;font-size:12px;cursor:pointer;white-space:nowrap;
}
.dpf-mini:hover{background:color-mix(in srgb,currentColor 12%,transparent);color:var(--dsw-alias-label-primary,#111)}
.dpf-detail{
  border-top:1px solid var(--dsw-alias-border-l2,#eee);
  padding:8px 10px;display:flex;flex-direction:column;gap:7px;max-height:180px;overflow-y:auto;
}
.dpf-label{font-size:10.5px;color:var(--dsw-alias-label-tertiary,#888);letter-spacing:.4px;text-transform:uppercase}
.dpf-chips{display:flex;flex-wrap:wrap;gap:5px}
.dpf-chip{font-size:11px;padding:1px 7px;border-radius:99px;background:color-mix(in srgb,currentColor 7%,transparent);border:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.dpf-note{font-size:11.5px;color:var(--dsw-alias-label-secondary,#555)}
.dpf-warnline{font-size:11.5px;color:var(--dsw-alias-state-warn-primary,#b26a00)}
.dpf-errline{font-size:11.5px;color:var(--dsw-alias-state-error-primary,#c02a36)}
.dpf-ask{
  position:fixed;z-index:2147483000;right:16px;bottom:96px;
  width:min(380px,calc(100vw - 32px));display:flex;flex-direction:column;gap:8px;
  background:var(--dsw-alias-bg-module-platform,#fff);color:var(--dsw-alias-label-primary,#111);
  border:1px solid var(--dsw-alias-border-l2,#ddd);border-radius:12px;
  box-shadow:var(--dsw-shadow-lv3,0 10px 28px rgba(0,0,0,.16));padding:10px 11px;
  font-size:12.5px;line-height:1.55;
}
.dpf-ask-title{display:flex;align-items:center;gap:6px;font-weight:600;font-size:12.5px}
.dpf-ask-title span{flex:1}
.dpf-ask textarea{
  width:100%;box-sizing:border-box;min-height:64px;resize:vertical;
  border:1px solid var(--dsw-alias-border-l2,#ccc);border-radius:8px;
  background:var(--dsw-alias-bg-input,#fff);color:inherit;
  padding:7px 9px;font-size:12.5px;line-height:1.5;font-family:inherit;outline:none;
}
.dpf-ask textarea:focus{border-color:var(--dsw-alias-brand-primary,#4f8cff)}
.dpf-ask-chips{display:flex;flex-wrap:wrap;gap:5px}
.dpf-ask-chip{
  border:1px solid var(--dsw-alias-border-l2,#ddd);background:transparent;color:var(--dsw-alias-label-secondary,#555);
  border-radius:99px;padding:2px 8px;font-size:11px;cursor:pointer;
}
.dpf-ask-chip:hover{color:var(--dsw-alias-label-primary,#111);background:color-mix(in srgb,currentColor 8%,transparent)}
.dpf-ask-foot{display:flex;align-items:center;justify-content:flex-end;gap:7px}
.dpf-primary{
  border:none;border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer;
  background:var(--dsw-alias-button-primary-fill,#4f8cff);color:var(--dsw-alias-label-primary-foreground,#fff);
}
.dpf-primary:hover{background:var(--dsw-alias-button-primary-hover,#3d7ef0)}
.dpf-ghost{
  border:1px solid var(--dsw-alias-border-l2,#ddd);background:transparent;color:var(--dsw-alias-label-secondary,#555);
  border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer;
}
.dpf-ghost:hover{color:var(--dsw-alias-label-primary,#111);background:color-mix(in srgb,currentColor 8%,transparent)}
`;

    function ensureStyles() {
      if (typeof document === "undefined") return;
      const id = "dsh-prompt-forge-plus/styles";
      if (document.querySelector(`style[data-plugin-css="${id}"]`)) return;
      const tag = document.createElement("style");
      tag.dataset.plugin = "dsh-prompt-forge-plus";
      tag.dataset.pluginCss = id;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }

    /* -------------------------------------------------------------- */
    /* Transport                                                      */
    /* -------------------------------------------------------------- */

    async function streamOptimize({ draft, sessionId, model, instruction, previous, pick, signal, onEvent }) {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ draft, sessionId, model, instruction, previous, pick }),
        signal,
      });
      if (!res.ok || !res.body) {
        let detail = "";
        try {
          const payload = await res.json();
          detail = payload?.error || "";
        } catch {
          detail = "";
        }
        throw new Error(detail || `${res.status} ${res.statusText || ""}`.trim());
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index;
        while ((index = buffer.indexOf("\n\n")) >= 0) {
          const block = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          let event = "message";
          let data = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) event = line.slice(6).trim();
            else if (line.startsWith("data:")) data += line.slice(5).trim();
          }
          if (!data) continue;
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = { text: data };
          }
          onEvent(event, parsed);
        }
      }
    }

    /* The browser only resolves which model the Session currently has selected;
     * conversation and project facts are read host-side from the same Session. */
    function currentModel(ctx, sessionId) {
      try {
        const dir = ctx.modelDirectories?.directoryFor?.(sessionId);
        const state = dir?.store?.getSnapshot?.();
        const current = state?.current;
        if (current?.provider && current?.model) {
          return {
            provider: current.provider,
            model: current.model,
            reasoningEffort: current.reasoningEffort || "",
          };
        }
      } catch {
        /* fall through to the durable projection */
      }
      try {
        const snapshot = ctx.sessions?.list?.getSnapshot?.();
        const entry = snapshot?.byId?.[sessionId];
        const selection = entry?.projectionValues?.modelSelection;
        const pick = selection?.next || selection?.lastUsed;
        if (pick?.provider && pick?.model) {
          return { provider: pick.provider, model: pick.model };
        }
      } catch {
        /* no selection available */
      }
      return null;
    }

    const compactForComposer = (text) =>
      String(text || "").replace(/\r/g, "").replace(/\n{2,}/g, "\n").trim();

    const countChars = (text) => Array.from(String(text || "")).length;

    /* -------------------------------------------------------------- */
    /* Component                                                      */
    /* -------------------------------------------------------------- */

    function PromptForgeEntry(props) {
      const ctx = props.ctx;
      const useInput = props.useInput;
      const inputActions = props.inputActions;
      const sessionId = props.sessionId;

      const draft =
        typeof useInput === "function"
          ? useInput((state) => state?.draft ?? "") ?? ""
          : (props.draft ?? "");

      const [phase, setPhase] = useState("idle"); // idle | running | done | error
      const [result, setResult] = useState(null);
      const [lint, setLint] = useState(null);
      const [error, setError] = useState("");
      const [toast, setToast] = useState(false);
      const [details, setDetails] = useState(false);
      const [askOpen, setAskOpen] = useState(false);
      const [askText, setAskText] = useState("");
      const [origin, setOrigin] = useState("");
      const [generated, setGenerated] = useState("");
      const [gestureHint, setGestureHint] = useState(false);
      const [gesture, setGesture] = useState("idle");
      const [notice, setNotice] = useState("");
      const [hintPos, setHintPos] = useState({ left: 0, top: 0 });

      const abortRef = useRef(null);
      const buttonRef = useRef(null);
      const pressRef = useRef({ x: 0, y: 0, armed: false, intent: "idle", pointerId: null });
      const originRef = useRef("");
      const generatedRef = useRef("");
      const pickRef = useRef(0);
      const suppressClickRef = useRef(false);
      const longTimerRef = useRef(null);
      const textareaRef = useRef(null);
      const baseRef = useRef("");

      const setDraft = useCallback(
        (text) => {
          if (inputActions && typeof inputActions.setDraft === "function") {
            inputActions.setDraft(text);
          }
        },
        [inputActions],
      );

      useEffect(() => {
        ensureStyles();
      }, []);

      const current = draft.trim();
      const untouched =
        phase === "done" && generated !== "" && current === generated.trim();
      const canUndo = untouched && origin !== "";

      useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => {
          setNotice("");
          setToast(false);
        }, 2600);
        return () => clearTimeout(timer);
      }, [notice]);

      /* Successful toasts fade; warnings stay until dismissed so the
       * "model invented a number" note cannot vanish. */
      const warningCount = (result?.checks || []).filter((c) => c.level !== "info").length;
      useEffect(() => {
        if (phase !== "done" || !toast || warningCount > 0) return;
        const timer = setTimeout(() => setToast(false), 6000);
        return () => clearTimeout(timer);
      }, [phase, toast, warningCount]);

      useEffect(() => {
        if (phase !== "idle" || result?.status !== "SKIP" || !toast) return;
        const timer = setTimeout(() => setToast(false), 4000);
        return () => clearTimeout(timer);
      }, [phase, result, toast]);

      useEffect(() => () => clearLongTimer(), []);

      useEffect(() => {
        if (!askOpen) return;
        const timer = setTimeout(() => textareaRef.current?.focus?.(), 30);
        const onKey = (e) => {
          if (e.key === "Escape") closeAsk();
        };
        window.addEventListener("keydown", onKey);
        return () => {
          clearTimeout(timer);
          window.removeEventListener("keydown", onKey);
        };
      }, [askOpen]);

      function clearLongTimer() {
        if (longTimerRef.current) {
          clearTimeout(longTimerRef.current);
          longTimerRef.current = null;
        }
      }

      function abort() {
        abortRef.current?.abort?.();
        abortRef.current = null;
        setPhase("idle");
        setToast(false);
      }

      async function optimize({ base, instruction }) {
        const snapshot = String(base || "").trim();
        if (!snapshot) return;

        const sameChain =
          originRef.current !== "" && snapshot === originRef.current;
        const refreshing =
          sameChain &&
          generatedRef.current !== "" &&
          String(draft || "").trim() === generatedRef.current.trim();
        /* Same draft, click again: this is a slot change, not a rewrite.
         * The host serves slots 2 and 3 from cache without a model call. */
        const pick = refreshing ? pickRef.current + 1 : 0;

        if (!sameChain) {
          originRef.current = snapshot;
          setOrigin(snapshot);
          generatedRef.current = "";
          setGenerated("");
          pickRef.current = 0;
        }

        abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setPhase("running");
        setToast(true);
        setDetails(false);
        setResult(null);
        setLint(null);
        setError("");
        setNotice("");

        try {
          let skipped = false;
          await streamOptimize({
            draft: snapshot,
            sessionId,
            model: currentModel(ctx, sessionId),
            instruction: String(instruction || "").trim(),
            previous: refreshing ? generatedRef.current : "",
            pick,
            signal: controller.signal,
            onEvent(event, payload) {
              if (event === "lint") setLint(payload);
              else if (event === "result") {
                setResult(payload);
                if (payload?.status === "SKIP") {
                  skipped = true;
                  setPhase("idle");
                  return;
                }
                if (!payload?.prompt) {
                  setError(TEXT.emptyResult);
                  setPhase("error");
                  return;
                }
                const next = compactForComposer(payload.prompt);
                generatedRef.current = next;
                setGenerated(next);
                setDraft(next);
                const dir = payload.direction;
                if (dir && dir.total > 0) {
                  pickRef.current = Number(dir.slot) || 0;
                  setNotice(
                    `${dir.axisLabel} · 方向 ${Number(dir.slot) + 1}/${dir.total}：${dir.slotLabel}` +
                      (dir.cached ? "（已缓存，未重新生成）" : ""),
                  );
                } else {
                  pickRef.current = 0;
                }
                setPhase("done");
              } else if (event === "error") {
                setError(payload.message || TEXT.netErr);
                setPhase("error");
              }
            },
          });
          if (skipped) setPhase("idle");
        } catch (err) {
          if (controller.signal.aborted) return;
          setError(String(err?.message || TEXT.netErr));
          setPhase("error");
          setToast(true);
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
        }
      }

      /* A fresh chain starts from the text the user currently sees; a
       * refresh starts from the saved original, never from the rewrite. */
      function resolveBase() {
        const text = String(draft || "").trim();
        if (!text) return "";
        const refreshing =
          originRef.current !== "" &&
          generatedRef.current !== "" &&
          text === generatedRef.current.trim();
        return refreshing ? originRef.current : text;
      }

      function onClick(event) {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        if (phase === "running") return;
        /* Keyboard/desktop equivalents for the two long-press gestures. */
        if (event?.shiftKey) {
          openAsk();
          return;
        }
        if (event?.altKey) {
          if (canUndo) undo();
          else {
            setNotice(TEXT.noUndo);
            setToast(true);
          }
          return;
        }
        const base = resolveBase();
        if (!base) return;
        optimize({ base });
      }

      function openAsk(event) {
        event?.preventDefault?.();
        suppressClickRef.current = true;
        const base = resolveBase();
        if (!base) return;
        baseRef.current = base;
        setAskText("");
        setAskOpen(true);
        setToast(false);
      }

      function closeAsk() {
        setAskOpen(false);
        setAskText("");
      }

      function submitAsk() {
        const base = baseRef.current || resolveBase();
        const instruction = askText.trim();
        closeAsk();
        if (!base) return;
        optimize({ base, instruction: instruction || undefined });
      }

      function armGesture(event) {
        const p = pressRef.current;
        if (!p || p.armed) return;
        p.armed = true;
        const r = buttonRef.current?.getBoundingClientRect?.();
        if (r) {
          const width = 150;
          const left = Math.min(
            Math.max(12, r.left + r.width / 2 - width / 2),
            window.innerWidth - width - 12,
          );
          setHintPos({ left, top: Math.max(12, r.top - 84) });
        }
        setGestureHint(true);
        setGesture("idle");
        navigator.vibrate?.(10);
      }

      function onPointerDown(event) {
        if (phase === "running") return;
        if (event.button !== 0) return;
        suppressClickRef.current = false;
        clearLongTimer();
        pressRef.current = {
          x: event.clientX,
          y: event.clientY,
          armed: false,
          intent: "idle",
          pointerId: event.pointerId,
        };
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch {
          /* capture is best-effort */
        }
        longTimerRef.current = setTimeout(() => {
          longTimerRef.current = null;
          armGesture();
        }, LONG_PRESS_MS);
      }

      function onPointerMove(event) {
        const p = pressRef.current;
        if (!p.armed) {
          /* Moving before the timer means scroll/drag, not a long press. */
          if (Math.hypot(event.clientX - p.x, event.clientY - p.y) > 14) clearLongTimer();
          return;
        }
        const dy = event.clientY - p.y;
        const next = dy >= 26 ? "undo" : dy <= -26 ? "menu" : "idle";
        if (next !== p.intent) {
          p.intent = next;
          setGesture(next);
        }
        if (event.cancelable) event.preventDefault();
      }

      function finishGesture() {
        clearLongTimer();
        const p = pressRef.current;
        const armed = p.armed;
        const intent = p.intent;
        p.armed = false;
        p.intent = "idle";
        setGestureHint(false);
        setGesture("idle");
        if (!armed) return;
        suppressClickRef.current = true;
        if (intent === "undo") {
          if (canUndo) undo();
          else {
            setNotice(TEXT.noUndo);
            setToast(true);
          }
        } else {
          openAsk();
        }
      }

      function cancelGesture() {
        clearLongTimer();
        pressRef.current.armed = false;
        pressRef.current.intent = "idle";
        setGestureHint(false);
        setGesture("idle");
      }

      function undo() {
        if (originRef.current) setDraft(originRef.current);
        originRef.current = "";
        generatedRef.current = "";
        pickRef.current = 0;
        setOrigin("");
        setGenerated("");
        setPhase("idle");
        setResult(null);
        setToast(true);
        setNotice(TEXT.undone);
        setDetails(false);
        setError("");
      }

      const summary = (() => {
        if (notice) return notice;
        if (phase === "running") return TEXT.running;
        if (phase === "error") return String(error || TEXT.failed);
        if (!result) return TEXT.done;
        if (result.status === "SKIP") return TEXT.skip;
        const before = countChars(origin || "");
        const after = countChars(generated || result.prompt || "");
        const tail = result.fallback ? ` · ${TEXT.fallback}` : "";
        const warn = warningCount > 0 ? ` · ${warningCount} 条提醒` : "";
        return `${TEXT.done} ${before} → ${after} ${TEXT.chars}${tail}${warn}`;
      })();

      const tone = phase === "error" ? "error" : warningCount > 0 ? "warn" : "normal";

      const button = h(
        "button",
        {
          type: "button",
          className: "dpf-btn",
          title: `${TEXT.button}；Shift+点击=菜单，Alt+点击=还原`,
          "aria-label": TEXT.button,
          "data-running": phase === "running" ? "1" : "0",
          ref: buttonRef,
          disabled: !current || phase === "running",
          onPointerDown,
          onPointerMove,
          onPointerUp: finishGesture,
          onPointerCancel: cancelGesture,
          onContextMenu: (e) => e.preventDefault(),
          onClick,
        },
        "✨",
      );

      const diagnosis =
        (result?.diagnosis?.length ? result.diagnosis : lint?.items?.map((i) => i.label)) || [];

      const contextInfo = result?.contextInfo;
      const modelInfo = result?.modelInfo;
      const contextParts = [];
      if (contextInfo?.turns > 0) contextParts.push(`${contextInfo.turns}${TEXT.turnsUnit}`);
      if (contextInfo?.project) contextParts.push(`${TEXT.projectTag} ${contextInfo.project.name}`);
      const contextText = contextParts.length ? contextParts.join(" · ") : TEXT.noContext;
      const requestedText = modelInfo?.requested
        ? `${modelInfo.requested.provider}/${modelInfo.requested.model}`
        : "";
      const modelUsedText = modelInfo?.used
        ? `${modelInfo.used.provider}/${modelInfo.used.model}`
        : "";
      const modelText = modelUsedText
        ? `${modelUsedText} · ${modelInfo.aligned ? TEXT.sessionModel : TEXT.modelMismatch}${
            requestedText && !modelInfo.aligned ? `（${TEXT.requestedWas} ${requestedText}）` : ""
          }`
        : requestedText
          ? `${TEXT.requestedWas} ${requestedText} · ${TEXT.fallback}`
          : TEXT.fallback;

      const detail = details
        ? h(
            "div",
            { className: "dpf-detail", "aria-live": "polite" },
            h("div", { className: "dpf-label", children: TEXT.contextTitle }),
            h("div", { className: "dpf-note", children: contextText }),
            h("div", { className: "dpf-label", children: TEXT.modelTitle }),
            h("div", { className: "dpf-note", children: modelText }),
            result?.guard
              ? h(
                  React.Fragment,
                  null,
                  h("div", { className: "dpf-label", children: TEXT.guardTitle }),
                  h("div", {
                    className: "dpf-note",
                    children:
                      {
                        none: TEXT.guardNone,
                        minimal: TEXT.guardMinimal,
                        standard: TEXT.guardStandard,
                        strict: TEXT.guardStrict,
                        repair: TEXT.guardRepair,
                      }[result.guard] || TEXT.guardStandard,
                  }),
                )
              : null,
            diagnosis.length
              ? h(
                  React.Fragment,
                  null,
                  h("div", { className: "dpf-label", children: TEXT.diagTitle }),
                  h(
                    "div",
                    { className: "dpf-chips" },
                    diagnosis.slice(0, 8).map((label, index) =>
                      h("span", {
                        key: `d${index}`,
                        className: "dpf-chip",
                        title: String(label),
                        children: String(label).split(/→|->/)[0].trim(),
                      }),
                    ),
                  ),
                )
              : null,
            result?.questions?.length
              ? h(
                  React.Fragment,
                  null,
                  h("div", { className: "dpf-label", children: TEXT.questionsTitle }),
                  h(
                    "div",
                    { className: "dpf-note", style: { display: "grid", gap: 2 } },
                    result.questions.map((q, index) => h("div", { key: `q${index}` }, `• ${q}`)),
                  ),
                )
              : null,
            result?.checks?.length
              ? h(
                  React.Fragment,
                  null,
                  h("div", { className: "dpf-label", children: TEXT.checksTitle }),
                  h(
                    "div",
                    { style: { display: "grid", gap: 2 } },
                    result.checks.map((check, index) =>
                      h(
                        "div",
                        {
                          key: `c${index}`,
                          className: check.level === "error" ? "dpf-errline" : "dpf-warnline",
                        },
                        `• ${check.message}`,
                      ),
                    ),
                  ),
                )
              : null,
            result?.fallback && result.status !== "SKIP"
              ? h("div", { className: "dpf-warnline", children: TEXT.fallback })
              : null,
            result?.changes
              ? h("div", { className: "dpf-note", children: `${TEXT.changes}${result.changes}` })
              : null,
          )
        : null;

      const toastNode =
        toast && !askOpen
          ? h(
              "div",
              {
                className: "dpf-toast",
                role: "status",
                "aria-live": "polite",
              },
              h(
                "div",
                { className: "dpf-row" },
                h("span", { className: "dpf-status", "data-tone": tone, title: summary, children: summary }),
                phase === "running"
                  ? h("button", { type: "button", className: "dpf-mini", onClick: abort, children: TEXT.cancel })
                  : null,
                phase === "error"
                  ? h("button", {
                      type: "button",
                      className: "dpf-mini",
                      onClick: () => optimize({ base: resolveBase() }),
                      children: TEXT.retry,
                    })
                  : null,
                phase === "done" && result ? h(
                  "button",
                  {
                    type: "button",
                    className: "dpf-mini",
                    onClick: () => setDetails((v) => !v),
                  },
                  details ? TEXT.collapse : TEXT.details,
                ) : null,
                h("button", {
                  type: "button",
                  className: "dpf-mini",
                  "aria-label": TEXT.close,
                  onClick: () => {
                    setToast(false);
                    setDetails(false);
                  },
                  children: "✕",
                }),
              ),
              detail,
            )
          : null;

      const fillAsk = (value) => {
        setAskText((prev) => {
          const next = prev.trim() ? `${prev.trim()}，${value}` : value;
          return next;
        });
      };

      const hintNode = gestureHint
        ? h(
            "div",
            {
              className: "dpf-hint",
              style: { left: hintPos.left, top: hintPos.top },
              "aria-hidden": "true",
            },
            h("div", {
              className: "dpf-hint-row",
              "data-active": gesture === "menu" ? "1" : "0",
              children: TEXT.gestureMenu,
            }),
            h("div", {
              className: "dpf-hint-row",
              "data-active": gesture === "undo" ? "1" : "0",
              "data-off": canUndo ? "0" : "1",
              children: TEXT.gestureUndo,
            }),
          )
        : null;

      const askNode = askOpen
        ? h(
            "div",
            {
              className: "dpf-ask",
              role: "dialog",
              "aria-label": TEXT.askTitle,
            },
            h(
              "div",
              { className: "dpf-ask-title" },
              h("span", null, TEXT.askTitle),
              h("button", {
                type: "button",
                className: "dpf-mini",
                "aria-label": TEXT.close,
                onClick: closeAsk,
                children: "✕",
              }),
            ),
            h("textarea", {
              ref: textareaRef,
              value: askText,
              placeholder: TEXT.askPlaceholder,
              onChange: (e) => setAskText(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submitAsk();
              },
            }),
            h(
              "div",
              { className: "dpf-ask-chips" },
              TEXT.chips.map((chip) =>
                h(
                  "button",
                  {
                    key: chip,
                    type: "button",
                    className: "dpf-ask-chip",
                    onClick: () => fillAsk(chip),
                  },
                  chip,
                ),
              ),
            ),
            h("div", { className: "dpf-note", children: TEXT.askHint }),
            h(
              "div",
              { className: "dpf-ask-foot" },
              h("button", { type: "button", className: "dpf-ghost", onClick: closeAsk, children: TEXT.cancel }),
              h("button", { type: "button", className: "dpf-primary", onClick: submitAsk, children: TEXT.generate }),
            ),
          )
        : null;

      return h(
        React.Fragment,
        null,
        button,
        typeof document !== "undefined"
          ? ReactDOM.createPortal(
              h(React.Fragment, null, toastNode, askNode, hintNode),
              document.body,
            )
          : null,
      );
    }

    /* -------------------------------------------------------------- */
    /* Registration                                                   */
    /* -------------------------------------------------------------- */

    const inject = ["slots", "sessions", "modelDirectories"];

    function apply(ctx) {
      ensureStyles();
      const off = ctx.slots.inject("conversation.input.right", () =>
        ctx.slots.register(
          {
            name: "conversation.input.right",
            id: SLOT_ID,
            order: 9999,
          },
          (props) => h(PromptForgeEntry, { ...props, ctx }),
        ),
      );
      ctx.effect(() => () => off(), "dsh-prompt-forge-plus: composer entry lifecycle");
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.SLOT_ID = SLOT_ID;
    return module.exports;
  },
});
