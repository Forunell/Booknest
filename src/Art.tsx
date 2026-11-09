export function Icon({ kind = 0 }: { kind?: number }) {
  const paths = [
    <><circle cx="8" cy="25" r="4"/><circle cx="24" cy="25" r="4"/><path d="m11 22 15-18M21 22 6 4M16 16l2 2"/></>,
    <><path d="M7 9v8c0 9 9 13 9 13s9-4 9-13V9M7 15l9 5 9-5M11 25l5-3 5 3"/><path d="M11 7h10"/></>,
    <><path d="M5 9h22M8 5v9m5-9v9m6-9v9m5-9v9M7 19h18l-3 9H10z"/></>,
    <><path d="m5 8 18-4 3 8-18 4zM16 15l9 13M12 18l8 12"/></>,
    <><rect x="8" y="10" width="16" height="19" rx="4"/><path d="M9 10V4m5 6V4m4 6V4m5 6V4M13 20h6"/></>,
    <><path d="m16 3 3 9 10 4-10 3-3 10-4-10-9-3 9-4zM26 3v5m-3-2h6"/></>,
  ];
  return <svg width="34" height="34" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}
export function Avatar({ index = 0, name }: { index?: number; name: string }) {
  return <span className="avatar portrait" role="img" aria-label={`Демонстраційне фото майстра: ${name}`} style={{ backgroundPosition: `${index * 50}% top` }}/>;
}
