import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=[];self.links=[];self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if tag=='h1':self.h1+=1
  for key in ('href','src'):
   if key in a:self.links.append(a[key])
class SiteTests(unittest.TestCase):
 def test_page(self):
  p=Page();p.feed((ROOT/'index.html').read_text(encoding='utf-8'))
  self.assertEqual(p.h1,1)
  self.assertEqual(len(p.ids),len(set(p.ids)))
  for link in p.links:
   u=urlsplit(link)
   if not u.scheme and not u.netloc:
    if u.fragment:self.assertIn(u.fragment,p.ids)
    if u.path:self.assertTrue((ROOT/u.path).exists(),link)
   elif u.scheme:self.assertEqual(u.scheme,'https',link)
 def test_shared_layout(self):
  from scripts.site_layout import PAGES,synchronize
  for name in PAGES:
   with self.subTest(page=name):
    source=(ROOT/name).read_text(encoding='utf-8')
    self.assertEqual(source,synchronize(name,source))
    p=Page();p.feed(source)
    self.assertEqual(p.h1,1)
    self.assertEqual(len(p.ids),len(set(p.ids)))
    for link in p.links:
     u=urlsplit(link)
     if not u.scheme and not u.netloc:
      target=ROOT/u.path if u.path else ROOT/name
      if target.is_dir():target=target/'index.html'
      self.assertTrue(target.exists(),link)
      if u.fragment:
       q=Page();q.feed(target.read_text(encoding='utf-8'))
       self.assertIn(u.fragment,q.ids,link)
 def test_sitemap(self):
  tree=ET.parse(ROOT/'sitemap.xml')
  self.assertEqual(tree.find('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc').text,'https://mertgedik35.github.io/')
 def test_public_scope(self):
  s=(ROOT/'activity.js').read_text()
  self.assertIn("data.private!==false",s)
  self.assertIn("data.visibility!=='public'",s)
  self.assertIn("credentials:'omit'",s)
if __name__=='__main__':unittest.main()
