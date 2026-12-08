// 페이지(탭·섹션)가 React 앱을 그리는 shadow root. 앱의 CSS가 페이지 테마 변수만 물려받게 한다.
import { GLOBAL_CSS } from "@/styles";
import { UI_CSS } from "@/ui/styles";
import { SKIN_CSS } from "@/ui/skins";

export function mountRoot(): HTMLElement {
  const container = document.body.appendChild(document.createElement("div"));
  container.style.cssText = "position:fixed;inset:0";
  const shadow = container.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = GLOBAL_CSS + UI_CSS + SKIN_CSS;
  shadow.appendChild(style);
  const host = shadow.appendChild(document.createElement("div"));
  host.style.cssText = "position:absolute;inset:0;overflow:hidden";
  return host;
}
