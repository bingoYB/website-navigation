/** Hovered cards glow in the colours of their own icon: hands the icon that is
    already loaded to CSS as --icon (see .card::before). */
export function lendIcon(event: React.PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  const icon = card.querySelector<HTMLImageElement>(".mark img");
  if (icon?.currentSrc && !card.style.getPropertyValue("--icon"))
    card.style.setProperty("--icon", `url("${icon.currentSrc}")`);
}
