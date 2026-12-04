"use client";
import { usePathname } from "next/navigation";
const links = [{ href: "/", label: "⌂  Dashboard" }, { href: "/history", label: "▤  My Exam History" }, { href: "/selection", label: "☼  Take Exam" }];
export function AppNavigation(): React.JSX.Element { const pathname = usePathname(); if (pathname === "/assessment") return <></>; return <header className="app-nav"><a href="/" className="app-brand"><span>Examly</span></a><nav>{links.map((link) => <a className={pathname === link.href ? "active" : ""} href={link.href} key={link.href}>{link.label}</a>)}</nav></header>; }
