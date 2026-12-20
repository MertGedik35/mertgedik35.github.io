"""Collect public discovery metadata; retain last successful snapshot per source."""
import json, os
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/radar.json"
def get(url, github=False):
    headers = {"User-Agent": "MG-Public-Radar/1.0", "Accept": "application/json"}
    if github and os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urlopen(Request(url, headers=headers), timeout=25) as response:
        return json.loads(response.read(5_000_000))
def item(title, url, detail):
    u = urlsplit(url)
    if u.scheme != "https" or not u.hostname or u.username or u.password:
        raise ValueError("Invalid public URL")
    return {"title": str(title)[:180], "url": url, "detail": str(detail)[:220]}
def github():
    since = (datetime.now(timezone.utc)-timedelta(days=7)).date().isoformat()
    data = get("https://api.github.com/search/repositories?"+urlencode({"q":"is:public created:>="+since,"sort":"stars","order":"desc","per_page":12}), True)
    return [dict(item(x["full_name"], x["html_url"], str(x["stargazers_count"])+" stars · "+(x.get("language") or "Other")), stars=int(x["stargazers_count"])) for x in data["items"] if x.get("private") is False and x.get("visibility")=="public" and x["html_url"].startswith("https://github.com/")]
def hackernews():
    data = get("https://hn.algolia.com/api/v1/search?"+urlencode({"tags":"front_page","hitsPerPage":12}))
    return [item(x["title"], "https://news.ycombinator.com/item?id="+str(int(x["objectID"])), str(x.get("points") or 0)+" points") for x in data["hits"] if x.get("title")]
def models():
    data = get("https://huggingface.co/api/models?"+urlencode({"sort":"trendingScore","direction":-1,"limit":12}))
    return [item(x["id"], "https://huggingface.co/"+x["id"], x.get("pipeline_tag") or "AI model") for x in data if x.get("private") is False and x.get("id")]
def research():
    url = "https://export.arxiv.org/api/query?"+urlencode({"search_query":"cat:cs.AI OR cat:cs.LG","sortBy":"submittedDate","sortOrder":"descending","max_results":12})
    with urlopen(Request(url,headers={"User-Agent":"MG-Public-Radar/1.0"}),timeout=30) as response:
        root = ET.fromstring(response.read(2_000_000))
    ns = {"a":"http://www.w3.org/2005/Atom"}
    return [item(" ".join(e.findtext("a:title",default="",namespaces=ns).split()),e.findtext("a:id",namespaces=ns).replace("http://arxiv.org/","https://arxiv.org/"),"arXiv preprint · "+e.findtext("a:published",default="",namespaces=ns)[:10]) for e in root.findall("a:entry",ns)]
def agents():
    data = get("https://api.github.com/search/repositories?"+urlencode({"q":"is:public archived:false topic:agent-skills","sort":"updated","order":"desc","per_page":12}), True)
    return [item(x["full_name"],x["html_url"],str(x["stargazers_count"])+" stars · Agent Skills topic") for x in data["items"] if x.get("private") is False and x.get("visibility")=="public" and x["html_url"].startswith("https://github.com/")]
def opportunities():
    # Official public program pages; availability and eligibility are not inferred.
    entries = [
        ("GitHub Education","https://education.github.com/pack","Student benefits · eligibility applies"),
        ("Microsoft for Startups","https://www.microsoft.com/en-us/startups","Startup resources · check current terms"),
        ("Y Combinator Startup School","https://www.startupschool.org/","Founder education · check current access"),
        ("Google for Startups","https://startup.google.com/","Startup programs · regional eligibility varies"),
        ("freeCodeCamp","https://www.freecodecamp.org/","Free developer education"),
        ("Hugging Face Learn","https://huggingface.co/learn","Open learning resources"),
    ]
    return [item(*entry) for entry in entries]
def free_apis():
    entries = [
        ("GitHub REST API","https://docs.github.com/en/rest","Public repository metadata · rate limits"),
        ("Hacker News API","https://github.com/HackerNews/API","Public technology discussions"),
        ("Open-Meteo","https://open-meteo.com/","Weather · free non-commercial tier, terms apply"),
        ("arXiv API","https://info.arxiv.org/help/api/index.html","Research metadata · usage limits"),
        ("Open Library API","https://openlibrary.org/developers/api","Book metadata · usage limits"),
        ("World Bank API","https://datahelpdesk.worldbank.org/knowledgebase/topics/125589-developer-information","Global development indicators"),
    ]
    return [item(*entry) for entry in entries]
def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {"sources":{}}
    sources = old["sources"]
    success = 0
    refreshed = set()
    for key, fn in [("github",github),("news",hackernews),("models",models),("research",research),("agents",agents)]:
        try:
            items = fn()
            if not items: raise ValueError("Empty response")
            sources[key] = {"updated":datetime.now(timezone.utc).isoformat(),"items":items}
            success += 1
            refreshed.add(key)
        except Exception as exc:
            print(key, "refresh failed:", type(exc).__name__)
    sources["opportunities"] = {"updated":None,"items":opportunities()}
    sources["apis"] = {"updated":None,"items":free_apis()}
    if not success: raise SystemExit("All sources failed; retaining snapshot")
    OUT.parent.mkdir(exist_ok=True)
    history = old.get("history", {})
    now = datetime.now(timezone.utc)
    cutoff = (now-timedelta(days=30)).isoformat()
    if "github" in refreshed:
        for entry in sources["github"]["items"]:
            if "stars" not in entry: continue
            samples = history.setdefault(entry["url"], [])
            if not samples or samples[-1]["at"] != sources["github"]["updated"]:
                samples.append({"at":sources["github"]["updated"],"stars":entry["stars"]})
    history = {url:[s for s in samples if s["at"]>=cutoff][-124:] for url,samples in history.items()}
    history = {url:samples for url,samples in history.items() if samples}
    for entry in sources.get("github",{}).get("items",[]):
        entry.pop("growth_24h",None)
        samples = history.get(entry["url"],[])
        if "stars" not in entry or not samples: continue
        latest = datetime.fromisoformat(samples[-1]["at"])
        candidates = [s for s in samples[:-1] if 21 <= (latest-datetime.fromisoformat(s["at"])).total_seconds()/3600 <= 27]
        if candidates:
            baseline = min(candidates,key=lambda s:abs((latest-datetime.fromisoformat(s["at"])).total_seconds()-86400))
            entry["growth_24h"] = entry["stars"]-baseline["stars"]
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps({"sources":sources,"history":history},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(OUT)
    rss = ET.Element("rss",version="2.0")
    channel = ET.SubElement(rss,"channel")
    for tag,value in [("title","Mert Gedik — Daily Radar"),("link","https://mertgedik35.github.io/radar.html"),("description","Automated public technology discoveries")]:
        ET.SubElement(channel,tag).text=value
    for key,source in sources.items():
        for entry in source["items"]:
            node=ET.SubElement(channel,"item")
            for tag,value in [("title",entry["title"]),("link",entry["url"]),("description",entry["detail"]),("category",key)]:
                ET.SubElement(node,tag).text=value
            ET.SubElement(node,"guid",isPermaLink="true").text=entry["url"]
    ET.ElementTree(rss).write(ROOT/"radar.xml",encoding="utf-8",xml_declaration=True)
if __name__ == "__main__": main()
