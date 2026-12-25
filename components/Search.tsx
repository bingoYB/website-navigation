"use client";

import type { Site } from "@/data/schema";
import { createSearch } from "@/utils/search";
import { useLiveSites } from "@/state/catalog";
import { useKeywords } from "@/state/keywords";
import { useConsult } from "@/state/consult";
import { parseQuestion } from "@/utils/consult";
import { track } from "@/utils/events";
import {
  assistants,
  engineAction,
  engineKey,
  searchEngines,
  type Engine,
} from "@/utils/engines";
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
import dynamic from "next/dynamic";
import Image from "next/image";
import React, {
  DOMAttributes,
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ConsultWaiting from "./ConsultWaiting";
import "@/styles/ai.css";

// Loaded with the first question.
const Consult = dynamic(() => import("./Consult"), {
  ssr: false,
  loading: ConsultWaiting,
});

const unmatched = "站内没有对上的，换个说法，或问问 AI";

type Row = {
  key: string;
  icon: React.ReactNode;
  text: string;
  note: string;
  open: () => void;
  /** Stays in view while longer results scroll. */
  stays?: boolean;
};

const EngineIcon = ({ icon, size }: { icon: string; size: number }) => (
  <Image src={icon} width={size} height={size} alt="" unoptimized />
);

export default function Search({ sites: snapshot }: { sites: Site[] }) {
  const sites = useLiveSites(snapshot);
  const { items } = useFavorites();
  // The visitor's own custom favorites are searched too, ahead of the catalog.
  const custom = useMemo(() => {
    const index = catalogIndex(sites);
    return items.filter((item) => isCustom(item, index));
  }, [sites, items]);
  const composingRef = useRef(false);
  const [searchState, setSearchState] = useState(false);
  const keywordsOf = useKeywords(searchState);
  const canConsult = useConsult(searchState);
  const search = useMemo(
    () => createSearch([...custom, ...sites], keywordsOf),
    [custom, sites, keywordsOf],
  );
  const [query, setQuery] = useState("");
  // The question put to 问仙人: its answer takes the place of the results.
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState({ options: 0, message: "" });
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

  function openTab(url: string) {
    setSearchState(false);
    setSelected(0);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  function openSite(site: { url: string; name: string }) {
    track("outbound_click");
    recordVisit({ url: site.url, name: displayName(site.name) });
    openTab(site.url);
  }
  function openEngine(target: Engine, text = query) {
    track("search", target.ai ? "ai" : "engine");
    if (!local.length) track("search_no_result");
    openTab(target.searchUrl + encodeURIComponent(text));
  }
  function consult() {
    if (parseQuestion(query)) track("action", "consult");
    setAnswer({ options: 0, message: "" });
    setAsked(query);
    setSelected(0);
  }
  function change(text: string) {
    setQuery(text);
    setEngine([]);
    setAsked("");
    setSelected(0);
  }

  const rows: Row[] = [
    {
      key: "query",
      icon: activeSearchEngine.ai ? (
        <EngineIcon icon={activeSearchEngine.icon} size={22} />
      ) : (
        <Glass size={17} />
      ),
      text: query,
      note: engineAction(activeSearchEngine),
      open: () => openEngine(activeSearchEngine),
    },
    ...local.map((site) => ({
      key: "site " + site.url,
      icon: <SiteIcon {...site} personal={custom.includes(site)} />,
      text: displayName(site.name),
      note: new URL(site.url).hostname,
      open: () => {
        track("search", "local");
        openSite(site);
      },
    })),
    ...(canConsult
      ? [
          {
            key: "consult",
            icon: (
              <b className="sage" aria-hidden="true">
                仙
              </b>
            ),
            text: "问仙人：" + query,
            note: "从本站挑几个",
            open: consult,
            stays: local.length > 0,
          },
        ]
      : []),
    // Nothing here fits: a whole question is better off with an assistant.
    ...(local.length ? [] : assistants)
      .filter((assistant) => assistant !== activeSearchEngine)
      .map((assistant) => ({
        key: assistant.name,
        icon: <EngineIcon icon={assistant.icon} size={22} />,
        text: engineAction(assistant),
        note: "AI 助手",
        open: () => openEngine(assistant),
      })),
    ...engine.map((text, i) => ({
      key: "suggestion " + i,
      icon: <Glass size={17} />,
      text,
      note: engineAction(activeSearchEngine),
      open: () => openEngine(activeSearchEngine, text),
    })),
  ];

  const onKeyDown: DOMAttributes<HTMLInputElement>["onKeyDown"] = (event) => {
    if (composingRef.current || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      setSearchState(false);
      setSelected(0);
      event.currentTarget.blur();
      return;
    }
    if (isEnter(event)) {
      if (!query.trim()) return;
      // The options of an answer belong to components/Consult.tsx.
      if (asked) document.getElementById("option-" + selected)?.click();
      else rows[selected]?.open();
      return;
    }
    if (isDown(event) || isUp(event)) {
      event.preventDefault();
      setSearchState(true);
      const count = asked ? answer.options : rows.length;
      if (!count) return;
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
    const results = option?.closest<HTMLElement>(".panel");
    if (!option || !results || option.dataset.stays) return;
    const above = option.offsetTop;
    const below = above + option.offsetHeight;
    // The row that stays covers the end of the results.
    const covered =
      results.querySelector<HTMLElement>("[data-stays]")?.offsetHeight ?? 0;
    const height = results.clientHeight - covered;
    if (above < results.scrollTop) results.scrollTop = above;
    else if (below > results.scrollTop + height)
      results.scrollTop = below - height;
  }, [show, selected]);
  // Nine engines do not fit on a phone: bring the one in use to the middle.
  useEffect(() => {
    const button = document.querySelector('.engines [aria-pressed="true"]');
    const row = button?.parentElement;
    if (!row) return;
    const middle = (element: Element) => {
      const { left, width } = element.getBoundingClientRect();
      return left + width / 2;
    };
    row.scrollLeft += middle(button) - middle(row);
  }, [activeSearchEngine.name]);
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
        options={searchEngines.map(({ name, icon, ai }) => ({
          value: name,
          label: (
            <>
              <EngineIcon icon={icon} size={16} />
              {name}
              {ai && <small className="ai-tag">AI</small>}
            </>
          ),
        }))}
      />
      <div
        className="search"
        ref={box}
        data-open={show || recall}
        onBlur={(e) => {
          // An answer waits while the keyboard of a phone goes down or the
          // visitor looks at another tab.
          if (asked && !e.relatedTarget) return;
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setSearchState(false);
            setSelected(0);
          }
        }}
      >
        <Glass className="search-glass" size={21} aria-hidden="true" />
        <span className="search-line">
          <input
            id="search"
            ref={input}
            role="combobox"
            aria-label="说说想办的事，或搜索网站"
            aria-controls={show ? "results" : undefined}
            aria-expanded={show}
            aria-activedescendant={
              show && (!asked || answer.options)
                ? "option-" + selected
                : undefined
            }
            // Empty but there: the hint below shows while it does.
            placeholder=" "
            autoComplete="off"
            onFocus={() => setSearchState(true)}
            onClick={() => setSearchState(true)}
            value={query}
            onChange={(e) => {
              change(e.target.value);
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
          <span className="search-hint" aria-hidden="true">
            说说想办的事，比如<span>：把图片背景去掉</span>
            <span>抠图</span>
          </span>
        </span>
        {query ? (
          <button
            className="clear"
            aria-label="清空搜索"
            onClick={() => {
              change("");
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
          onClick={() => (query.trim() ? rows[0].open() : input.current.focus())}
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
        {show && !asked && (
          <div
            className="panel results"
            id="results"
            role="listbox"
            aria-label="搜索建议"
          >
            {rows.map(({ key, icon, text, note, open, stays }, i) => (
              <Fragment key={key}>
                <div
                  role="option"
                  id={"option-" + i}
                  aria-selected={selected === i}
                  data-stays={stays || undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={open}
                >
                  {icon}
                  <strong>{text}</strong>
                  <span>{note}</span>
                  {selected === i && <CornerDownLeft size={15} />}
                </div>
                {i === 0 && !local.length && (
                  <p className="results-note" role="presentation">
                    {unmatched}
                  </p>
                )}
              </Fragment>
            ))}
          </div>
        )}
        {asked && (
          // Kept while the panel is closed: an answer is not asked for twice.
          <div className="panel consult" hidden={!show}>
            <Consult
              question={asked}
              selected={selected}
              report={setAnswer}
              openSite={(site) => {
                track("action", "consult_open");
                openSite(site);
              }}
              openEngine={openEngine}
              back={() => {
                setAsked("");
                setSelected(0);
                input.current?.focus();
              }}
            />
          </div>
        )}
        <span className="sr-only" role="status">
          {asked ? answer.message : show && !local.length && unmatched}
        </span>
      </div>
    </>
  );
}
