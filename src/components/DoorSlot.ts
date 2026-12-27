"use client";
import { createContext, type ReactNode } from "react";

/** 홈에서는 점검 입력창이 건물 바로 위(넓은 화면은 오른쪽), 곧 건물 컴포넌트 안에 놓인다. */
export const DoorSlot = createContext<ReactNode>(null);
