"use client";

import type { Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import { useLiveSites } from "@/state/catalog";
import { track } from "@/utils/events";
import { assetPath } from "@/utils/assetPath";
import { getSearchSuggestions } from "@/service";
import {
  Search as Glass,
  ChevronDown,
  Check,
  X,
  CornerDownLeft,
} from "lucide-react";
import { displayName } from "@/utils/display";
import { catalogIndex, isCustom } from "@/utils/favorites";
import SiteIcon from "./SiteIcon";
import { useFavorites } from "./Favorites";
import { useLocalStorageState } from "@/utils/hooks/useLocalStorage";
import { isDown, isEnter, isUp } from "@/utils/keyBoard";
import Image from "next/image";
import React, {
  DOMAttributes,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const searchEngines = [
  {
    name: "百度",
    icon: assetPath("/img/scbaidu.png"),
    searchUrl: "https://www.baidu.com/s?wd=",
  },
  {
    name: "必应",
    icon: assetPath("/img/scbing.png"),
    searchUrl: "https://cn.bing.com/search?q=",
  },
  {
    name: "Google",
    icon: assetPath("/img/scgoogle.png"),
    searchUrl: "https://www.google.com/search?q=",
  },
];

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

  //搜索引擎选择的下拉框显示
  const [sChoiceVis, setSChoiceVis] = useState(false);

  // 目前选取的搜索引擎
  const [currentEngine, setCurrentEngine] = useLocalStorageState(
    "search_engine",
    {
      defaultValue: {
        engine: searchEngines[0].name,
      },
    },
  );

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
    if (site) track("outbound_click");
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
  const button = useRef<HTMLButtonElement>(null);
  const show = searchState && !!query.trim() && !sChoiceVis;
  useEffect(() => {
    function close(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) {
        setSearchState(false);
        setSChoiceVis(false);
        setSelected(0);
      }
    }
    function shortcut(e: KeyboardEvent) {
      if (
        e.isComposing ||
        document.querySelector("dialog[open], .sidebar[aria-modal]")
      )
        return;
      if (
        (e.key === "/" &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.altKey &&
          !(e.target instanceof HTMLInputElement)) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")
      ) {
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
    <div
      className="search"
      ref={box}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setSearchState(false);
          setSChoiceVis(false);
          setSelected(0);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && sChoiceVis) {
          setSChoiceVis(false);
          button.current.focus();
        }
      }}
    >
      <button
        ref={button}
        className="engine"
        title="切换搜索引擎"
        aria-label={`切换搜索引擎，当前为${activeSearchEngine.name}`}
        aria-expanded={sChoiceVis}
        onClick={() => setSChoiceVis(!sChoiceVis)}
      >
        <Image
          src={activeSearchEngine.icon}
          width={21}
          height={21}
          alt=""
          unoptimized
        />
        <ChevronDown size={15} />
      </button>
      {sChoiceVis && (
        <div className="panel engines">
          {searchEngines.map((s) => (
            <button
              key={s.name}
              onClick={() => {
                setCurrentEngine({ engine: s.name });
                setSChoiceVis(false);
                input.current.focus();
              }}
            >
              <Image src={s.icon} width={19} height={19} alt="" unoptimized />
              {s.name}
              {s === activeSearchEngine && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
      <input
        id="search"
        ref={input}
        role="combobox"
        aria-label="搜索网站或关键词"
        aria-controls={show ? "results" : undefined}
        aria-expanded={show}
        aria-activedescendant={show ? "option-" + selected : undefined}
        placeholder="搜索网站或输入关键词…"
        autoComplete="off"
        onFocus={() => {
          setSearchState(true);
          setSChoiceVis(false);
        }}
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
        <Glass size={21} />
      </button>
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
  );
}
