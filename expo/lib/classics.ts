// Goals and nights from each club's past, each found on YouTube when first asked for and played in the app.
// No react-native imports: tested with bun.
import type { ClubKey } from "./football";

export interface Classic {
  id: string;
  /** The video found for it when this list was written; the phone looks again and takes what YouTube has now. */
  video: string;
  year: string;
  title: string;
  /** What to type into YouTube. */
  query: string;
  /** Words the video's title must have; each entry is a set of alternatives. */
  must: string[][];
}

const R = ["rangers"];
const C = ["chelsea"];

export const classics: Record<ClubKey, Classic[]> = {
  rangers: [
    { id: "r-1972", video: "rtolWrFVZNc", year: "1972", title: "Cup Winners' Cup final, Rangers 3–2 Dynamo Moscow", query: "Rangers Dynamo Moscow 1972 Cup Winners Cup final", must: [R, ["1972", "barcelona", "moscow"]] },
    { id: "r-1979", video: "Uxp64HLTVqk", year: "1979", title: "Davie Cooper's Drybrough Cup final goal against Celtic", query: "Davie Cooper goal Celtic 1979 Drybrough Cup", must: [["cooper"], ["1979", "drybrough", "celtic"]] },
    { id: "r-1987", video: "-RtU113d2KY", year: "1987", title: "Davie Cooper's free kick in the League Cup final", query: "Davie Cooper free kick Aberdeen 1987 League Cup final", must: [["cooper"], ["aberdeen", "1987", "free kick"]] },
    { id: "r-1988", video: "cZsfydPL3q4", year: "1988", title: "Ray Wilkins's volley against Celtic", query: "Ray Wilkins volley Rangers Celtic 1988", must: [["wilkins"], ["celtic", "volley", "rangers"]] },
    { id: "r-1991", video: "dP5-LlRNu9c", year: "1991", title: "Mark Hateley's double wins the title against Aberdeen", query: "Rangers Aberdeen 1991 Hateley title decider", must: [R, ["aberdeen"], ["1991", "hateley"]] },
    { id: "r-1992", video: "DGrhhQyac70", year: "1992", title: "The Battle of Britain: Leeds United 1–2 Rangers", query: "Leeds United Rangers 1992 Hateley McCoist Battle of Britain", must: [R, ["leeds"]] },
    { id: "r-1993", video: "S_DmC4sZkkA", year: "1993", title: "Rangers 2–1 Marseille in the first Champions League", query: "Marseille Rangers 1993 Champions League", must: [R, ["marseille"]] },
    { id: "r-1996", video: "M2eid6zwKZs", year: "1996", title: "Paul Gascoigne's hat-trick clinches eight in a row", query: "Gascoigne hat trick Rangers Aberdeen 1996", must: [["gascoigne", "gazza"], ["aberdeen", "1996", "hat"]] },
    { id: "r-1997", video: "bqy8GoPi1Qk", year: "1997", title: "Brian Laudrup's header for nine in a row", query: "Laudrup header Dundee United 1997 nine in a row", must: [["laudrup", "nine in a row", "9 in a row"], ["dundee", "1997", "nine", "9"]] },
    { id: "r-1998", video: "7MZ6Ce5S8NM", year: "1998", title: "Jörg Albertz's free kick against Celtic", query: "Jorg Albertz free kick Celtic Rangers", must: [["albertz"]] },
    { id: "r-2002", video: "MfRwwY3kWkA", year: "2002", title: "Peter Løvenkrands wins the Scottish Cup final late", query: "Rangers Celtic 2002 Scottish Cup final Lovenkrands", must: [R, ["celtic", "lovenkrands"], ["2002", "lovenkrands"]] },
    { id: "r-2003", video: "rWaBJ9O2dcE", year: "2003", title: "The title won on the last day, 6–1 against Dunfermline", query: "Rangers Dunfermline 2003 6-1 title last day", must: [R, ["dunfermline", "2003"]] },
    { id: "r-2005", video: "a0-r4b6myvM", year: "2005", title: "Helicopter Sunday", query: "Helicopter Sunday 2005 Rangers Hibs", must: [["helicopter"]] },
    { id: "r-2008", video: "28t_On2i8lE", year: "2008", title: "Nacho Novo's penalty in Florence sends Rangers to the UEFA Cup final", query: "Fiorentina Rangers 2008 penalties Novo UEFA Cup semi final", must: [R, ["fiorentina", "novo"]] },
    { id: "r-2021", video: "IpNty7SqkXI", year: "2021", title: "Champions again: the 55th title", query: "Rangers 55 title 2021 champions trophy day Aberdeen", must: [R, ["55", "champions", "trophy"]] },
    { id: "r-2022", video: "iTHh_JYZ558", year: "2022", title: "Rangers 3–1 RB Leipzig, into the Europa League final", query: "Rangers 3-1 RB Leipzig 2022 Europa League semi final highlights", must: [R, ["leipzig"]] },
  ],
  chelsea: [
    { id: "c-1970", video: "97EkaC1KWHg", year: "1970", title: "FA Cup final replay, Chelsea 2–1 Leeds United", query: "Chelsea Leeds 1970 FA Cup final replay", must: [C, ["leeds"], ["1970"]] },
    { id: "c-1971", video: "VcokKACFzj4", year: "1971", title: "Cup Winners' Cup final against Real Madrid", query: "Chelsea Real Madrid 1971 Cup Winners Cup final", must: [C, ["real madrid", "madrid"], ["1971"]] },
    { id: "c-1997", video: "08MOSCK005k", year: "1997", title: "Roberto Di Matteo scores after 42 seconds at Wembley", query: "Chelsea Middlesbrough 1997 FA Cup final Di Matteo", must: [C, ["middlesbrough", "di matteo"], ["1997", "di matteo"]] },
    { id: "c-1998", video: "3cMdkZ8pWv4", year: "1998", title: "Gianfranco Zola wins the Cup Winners' Cup in Stockholm", query: "Chelsea Stuttgart 1998 Cup Winners Cup final Zola", must: [C, ["stuttgart", "zola"]] },
    { id: "c-2002", video: "rAabQVe2ED4", year: "2002", title: "Zola's back-heel flick against Norwich", query: "Zola backheel goal Norwich 2002", must: [["zola"], ["norwich", "backheel", "back heel", "flick"]] },
    { id: "c-2003", video: "cK6L2LahLNc", year: "2003", title: "Jesper Grønkjær's goal against Liverpool for a Champions League place", query: "Chelsea Liverpool 2003 Gronkjaer goal", must: [C, ["liverpool"], ["2003", "gronkjaer"]] },
    { id: "c-2005", video: "RequYfvcems", year: "2005", title: "Frank Lampard's two goals at Bolton win the title", query: "Bolton Chelsea 2005 Lampard title", must: [C, ["bolton"]] },
    { id: "c-2009", video: "dnFgHRPh4aA", year: "2009", title: "Michael Essien's volley against Barcelona", query: "Essien volley Barcelona 2009 Chelsea", must: [["essien"], ["barcelona", "volley"]] },
    { id: "c-2012a", video: "H532o9Saa74", year: "2012", title: "Fernando Torres finishes Barcelona at the Camp Nou", query: "Barcelona Chelsea 2012 Torres goal Camp Nou", must: [C, ["barcelona", "torres"], ["2012", "torres"]] },
    { id: "c-2012b", video: "lbQblGoHEn4", year: "2012", title: "Champions of Europe in Munich", query: "Bayern Munich Chelsea 2012 Champions League final highlights", must: [C, ["bayern", "munich"], ["2012", "final"]] },
    { id: "c-2019", video: "h0qtqZffxbo", year: "2019", title: "Eden Hazard's farewell in the Europa League final", query: "Chelsea Arsenal 2019 Europa League final Baku highlights", must: [C, ["arsenal"], ["2019", "europa", "final"]] },
    { id: "c-2021", video: "Q3GxnCr_1mg", year: "2021", title: "Kai Havertz wins the Champions League in Porto", query: "Manchester City Chelsea 2021 Champions League final highlights", must: [C, ["city"], ["2021", "final"]] },
    { id: "c-2025", video: "WRse9_XQuDc", year: "2025", title: "Club World Cup final, Chelsea 3–0 Paris Saint-Germain", query: "Chelsea 3-0 PSG Club World Cup final 2025 highlights", must: [C, ["psg", "paris"]] },
  ],
};
