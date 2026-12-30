export type Status = "Confirmed" | "Unclear" | "Missing" | "Not included";
export type Item = { id: string; label: string; status: Status; value: string; quote: string; source: "request" | "you" | "client" | "none"; priority: "High" | "Medium" | "Low"; question: string; options: string[] };
export type Result = { items: Item[]; review: string[]; conflicts: string[] };

type Topic = [id: string, label: string, match: RegExp, clear: RegExp | null, priority: Item["priority"], ask: string, options: string[], core: boolean];

const T: Topic[] = [
  ["purpose","Website type",/\b(website|web site|site|web app|portfolio|store|shop|bakery|restaurant|salon|clinic|business)\b/i,/\b(for (my|our|a|an)|portfolio|bakery|restaurant|salon|clinic|store|shop)\b/i,"High","What is the website for and who will use it?",["Show our business","Sell online","Take bookings"],true],
  ["pages","Pages",/\bpages?\b/i,/\b(\d+|one|two|three|four|five|single)[\s-]*pages?\b|\b(home|about|contact|services) page\b/i,"High","How many pages do you need, and which ones?",["1 page","3 to 5 pages","More than 5"],true],
  ["deadline","Deadline",/\b(deadline|asap|quickly|soon|urgent(ly)?|jaldi|fast|today|tomorrow|week|month|days?|by (mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}(st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*)\b/i,/\b(today|tomorrow|\d+\s*(days?|weeks?|months?)|by (mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}(st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*)\b/i,"High","What exact date do you need it live?",["Within 3 days","In 2 weeks","In 1 month"],true],
  ["done","Definition of done",/\b(done|complete when|approval|sign[- ]?off|launch|deliverables?)\b/i,/\b(done when|complete when|approval|sign[- ]?off)\b/i,"High","What must be true for you to call this finished?",["Live on your domain","Your written approval","All pages working"],true],
  ["content","Text and photos",/\b(content|text|copy|photos?|images?|logo)\b/i,/\b(i|we|client)\b.*\b(provide|send|give|share|have)\b/i,"High","Who will provide the text, photos and logo, and by when?",["I will send them","You create them","A mix of both"],true],
  ["design","Design style",/\b(modern|simple|clean|nice|good|attractive|beautiful|professional|premium|cool|design|colou?rs?|theme)\b/i,/\b(black|white|red|blue|green|yellow|pink|purple|orange|gold)\b/i,"Medium","Can you share 1 or 2 websites you like, and your colours?",["Minimal and light","Bold and dark","Match our logo"],true],
  ["budget","Budget",/\b(budget|price|cost|rupees?)\b|[₹$]|\brs\.?\s*\d/i,/\d/,"Medium","What budget have you set?",["Fixed amount","A range","Need a quote"],true],
  ["mobile","Mobile friendly",/\b(mobile|responsive|phone friendly)\b/i,null,"Low","Should it work well on phones?",["Yes","Desktop only"],false],
  ["payment","Online payment",/\b(payments?|pay|checkout|upi|order(ing)? online|online order(s|ing)?|cart)\b/i,null,"Medium","Do customers need to order or pay online?",["Yes, pay online","Order only","No"],true],
  ["contact","Contact option",/\b(contact|whatsapp|enquiry|inquiry|call button|form)\b/i,null,"Medium","How should visitors contact you?",["Form","WhatsApp button","Phone and email"],true],
  ["gallery","Gallery",/\b(gallery|photos|pictures|portfolio|show (our|my) \w+|catalog(ue)?|menu)\b/i,null,"Low","What should be shown, and about how many items?",["Under 10","10 to 50","More than 50"],false],
  ["login","User login",/\b(log[- ]?in|sign[- ]?(up|in)|accounts?|register|admin panel|dashboard)\b/i,null,"Medium","Who needs to log in, and what can they do?",["Only admin","Customers too","No login"],false],
  ["booking","Booking",/\b(book(ing)?s?|appointments?|reservations?)\b/i,null,"Medium","How should bookings be confirmed?",["Automatic","Manual approval"],false],
  ["who","Responsibilities",/\b(i|we) (will|shall|can)\b|\byou (will|have to|should|need to)\b|\b(hosting|domain|maintenance)\b/i,null,"Low","Who handles domain, hosting and updates?",["Client","Builder"],true],
];
const NEG = /\b(no|not|don'?t|do not|without|nahi|nahin|mat)\b/i;
const HEDGE = /\b(maybe|may be|something|some kind|kind of|type|etc|if possible|probably|might|shayad|not sure|later)\b/i;

export function analyze(text: string): Result {
  // Every clause is an exact slice of the request, so every quote is real.
  const clauses = text.split(/[.!?;\n]+|,(?!\d)|\bbut\b/i).map(s => s.trim()).filter(Boolean);
  const used = new Set<string>();
  const items: Item[] = T.flatMap<Item>(([id, label, match, clear, priority, question, options, core]) => {
    const hits = clauses.filter(c => match.test(c));
    hits.forEach(c => used.add(c));
    const base = { id, label, priority, question, options };
    if (!hits.length) return core ? [{ ...base, status: "Missing" as Status, value: "", quote: "", source: "none" as const }] : [];
    const firm = hits.find(c => !HEDGE.test(c) && (!clear || clear.test(c)));
    const quote = firm ?? hits[0];
    const status: Status = NEG.test(quote) && !/not sure/i.test(quote) ? "Not included" : firm ? "Confirmed" : "Unclear";
    return [{ ...base, status, value: status === "Unclear" ? "" : quote, quote, source: "request" as const }];
  });
  const conflicts: string[] = [];
  const one = clauses.find(c => /\b(single|one|1)[\s-]*page\b|\blanding page\b/i.test(c));
  const many = clauses.filter(c => /\b(about|contact|services|pricing|blog) page\b|\b([2-9]|\d{2,}|two|three|four|five)[\s-]*pages\b/i.test(c));
  if (one && many.length) conflicts.push(`"${one}" may conflict with "${many.join('", "')}". Ask which is right.`);
  return { items, conflicts, review: clauses.filter(c => !used.has(c) && c.includes(" ")) };
}
