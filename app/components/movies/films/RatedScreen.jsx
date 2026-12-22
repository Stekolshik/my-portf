"use client";
import React, { useState } from "react";
import RatedHeader from "../header/RatedHeader.jsx";
import RatedPage from "./RatedPage.jsx";

export default function RatedScreen() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="rated-content">
      <RatedHeader onSearch={setSearchQuery} />
      <RatedPage searchQuery={searchQuery} />
    </div>
  );
}
