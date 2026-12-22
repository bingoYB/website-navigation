"use client";

import type { Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import { useLiveSites } from "@/state/catalog";
import { track } from "@/utils/events";
import { engineKey, searchEngines } from "@/utils/engines";
import { getSearchSuggestions } from "@/service";
import {
  Search as Glass,
  ArrowRight,
  History,
  X,
  CornerDownLeft,
} from "lucide-react";
import Segmented from "./Segmented";
import { clearRecent, recordVisit, useRecent } from "@/utils/recent";
import { displayName } from "@/utils/display";
import { catalogIndex, isCustom } from "@/utils/favorites";
import SiteIcon from "./SiteIcon";
import { useFavorites } from "./Favorites";
import { useLocalStorageState } from "@/utils/hooks/useLocalStorage";
import { isDown, isEnter, isSlash, isUp } from "@/utils/keyBoard";
import Image from "next/image";
import React, {
  DOMAttributes,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export default function Search({ sites: snapshot }: { sites: Site[] }) {
  const sites = useLiveSites(snapshot);
  const { items } = useFavorites();
  // The visitor's own custom favorites are searched too, ahead of the catalog.
  const custom = useMemo(() => {
    const index = catalogIndex(sites);
    return items.filter((item) => isCustom(item, index));
  }, [sites, items]);
  const composingRef = useRef(false);
  const search = useMemo(
    () => createSearch([...custom, ...sites]),
    [custom, sites],
  );
  const [query, setQuery] = useState("");
  const [engine, setEngine] = useState<string[]>([]);
  const local = useMemo(() => search(query), [search, query]);
  useEffect(() => {
    if (!query.trim()) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const results = await getSearchSuggestions(query);
      if (!stale) setEngine(results.slice(0, 5));
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  const [currentEngine, setCurrentEngine] = useLocalStorageState(engineKey, {
    defaultValue: {
      engine: searchEngines[0].name,
    },
  });

  const activeSearchEngine =
    searchEngines.find((engine) => engine.name === currentEngine?.engine) ??
    searchEngines[0];

  const [selected, setSelected] = useState(0);
  const [searchState, setSearchState] = useState(false);

  function openResult(index: number) {
    if (!query.trim()) return;
    const site = local[index - 1];
    const text = engine[index - local.length - 1] ?? query;
    const url =
      site?.url ?? activeSearchEngine.searchUrl + encodeURIComponent(text);
    track("search", site ? "local" : "engine");
    if (!local.length) track("search_no_result");
    if (site) {
      track("outbound_click");
      recordVisit({ url: site.url, name: displayName(site.name) });
    }
    setSearchState(false);
    setSelected(0);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const onKeyDown: DOMAttributes<HTMLInputElement>["onKeyDown"] = (event) => {
    if (composingRef.current || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      setSearchState(false);
      setSelected(0);
      event.currentTarget.blur();
      return;
    }
    if (isEnter(event)) return openResult(selected);
    if (isDown(event) || isUp(event)) {
      event.preventDefault();
      setSearchState(true);
      const count = 1 + local.length + engine.length;
      setSelected((selected + (isDown(event) ? 1 : -1) + count) % count);
    }
  };

  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const visits = useRecent((state) => state.visits);
  const show = searchState && !!query.trim();
  const recall = searchState && !query.trim() && visits.length > 0;
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) {
        setSearchState(false);
        setSelected(0);
      }
    }
    function shortcut(e: KeyboardEvent) {
      if (
        e.isComposing ||
        document.querySelector("dialog[open], .sidebar[aria-modal]")
      )
        return;
      // ⌘K opens the command palette, see components/PaletteHost.tsx.
      if (isSlash(e)) {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", shortcut);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    if (!show) return;
    const option = document.getElementById("option-" + selected);
    const results = option?.parentElement;
    if (!option || !results) return;
    if (option.offsetTop < results.scrollTop)
      results.scrollTop = option.offsetTop;
    else if (
      option.offsetTop + option.offsetHeight >
      results.scrollTop + results.clientHeight
    )
      results.scrollTop =
        option.offsetTop + option.offsetHeight - results.clientHeight;
  }, [show, selected]);
  return (
    <>
      <Segmented
        className="engines"
        label="搜索引擎"
        value={activeSearchEngine.name}
        onChange={(name) => {
          setCurrentEngine({ engine: name });
          input.current?.focus({ preventScroll: true });
        }}
        options={searchEngines.map(({ name, icon }) => ({
          value: name,
          label: (
            <>
              <Image src={icon} width={16} height={16} alt="" unoptimized />
              {name}
            </>
          ),
        }))}
      />
      <div
        className="search"
        ref={box}
        data-open={show || recall}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setSearchState(false);
            setSelected(0);
          }
        }}
      >
        <Glass className="search-glass" size={21} aria-hidden="true" />
        <input
          id="search"
          ref={input}
          role="combobox"
          aria-label="搜索网站或关键词"
          aria-controls={show ? "results" : undefined}
          aria-expanded={show}
          aria-activedescendant={show ? "option-" + selected : undefined}
          placeholder={"搜索站内网站，或用" + activeSearchEngine.name + "搜索"}
          autoComplete="off"
          onFocus={() => setSearchState(true)}
          onClick={() => setSearchState(true)}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setEngine([]);
            setSelected(0);
            setSearchState(true);
          }}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          onKeyDown={onKeyDown}
        />
        {query ? (
          <button
            className="clear"
            aria-label="清空搜索"
            onClick={() => {
              setQuery("");
              setEngine([]);
              setSelected(0);
              input.current.focus();
            }}
          >
            <X size={18} />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
        <button
          id="searchBtn"
          aria-label="搜索"
          className="go"
          onClick={() => (query.trim() ? openResult(0) : input.current.focus())}
        >
          <ArrowRight size={21} />
        </button>
        {recall && (
          <div className="panel recall">
            <p>
              <History size={14} />
              最近访问
              <button onClick={clearRecent}>清除</button>
            </p>
            <div>
              {visits.slice(0, 8).map((visit) => (
                <a
                  key={visit.url}
                  href={visit.url}
                  data-outbound={visit.name}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                >
                  <SiteIcon {...visit} />
                  <span>{visit.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}
        {show && (
          <div
            className="panel results"
            id="results"
            role="listbox"
            aria-label="搜索建议"
          >
            {[query, ...local.map((s) => displayName(s.name)), ...engine].map(
              (text, i) => {
                const site = local[i - 1];
                return (
                  <div
                    key={i}
                    role="option"
                    id={"option-" + i}
                    aria-selected={selected === i}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => openResult(i)}
                  >
                    {site ? (
                      <SiteIcon {...site} personal={custom.includes(site)} />
                    ) : (
                      <Glass size={17} />
                    )}
                    <strong>{text}</strong>
                    <span>
                      {site
                        ? new URL(site.url).hostname
                        : activeSearchEngine.name + "搜索"}
                    </span>
                    {selected === i && <CornerDownLeft size={15} />}
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>
    </>
  );
}
