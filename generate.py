from pathlib import Path
from lxml import html
def read(f):return Path(f).read_text(encoding='utf8')
def write(f,s):Path(f).write_text(s,encoding='utf8')
orig=read('layout.tpl')
hero=read('hero.txt')
rs=read('research.tpl')
write('style.css',orig.split('<style>')[1].split('</style>')[0]+hero.split('<style>')[1].split('</style>')[0]+read('theme.css'))
write('evidence.js',rs.split('<script>')[1].split(';let n=0')[0]+';')
routes=['index','dashboard','forecast','inventory','pricing','affinity','research','cleaning','sales','baskets','evaluation','demo']
titles=['Home','Dashboard','Forecast','Inventory','Pricing','Affinity','Research','Cleaning','Sales','Baskets','Evaluation','Demo']
captions=['Full rack at twice the target','Stock · target · forecast','13 weeks + forecast in gold','Full rack at twice the target','Unit cost · offer · list price','Partner share by rank','200 products · 104 weeks','Raw · retained rows','Monthly sales · Jan 2010 onward','Basket share · top partners','MAE · lower is better','Stock · target · forecast']
guides=read('guide.txt').splitlines()
for i,k in enumerate(routes):
 def link(j,title=None):
  return f'<a data-page="{routes[j]}" href="{routes[j]}.html" class="{"active" if i==j  else ""}">{title or titles[j]}</a>'
 nav='<header><div>'+hero.split('<header><div>')[1].split('<button')[0]+'<nav>'+''.join(link(j) for j in range(7))+'</nav><button id="animate">Ⅱ Pause motion</button><button id="model">Switch model</button></div></header>'
 tree=html.fromstring(orig)
 main=tree.xpath('//main')[0]
 def eid(id):return tree.get_element_by_id(id)
 def show(node):area.append(node)
 area=html.Element('div',id='focus')
 finder=main.xpath('.//*[@class="finder"]')[0]
 hidden=html.Element('div',hidden='hidden')
 for child in list(main):hidden.append(child)
 main.append(hidden)
 if i>0:
  main.append(html.fromstring('<div class="trail"><span class="kicker">TEAM06　/　CODE603　 •　'+str(i).zfill(2)+'</span>'+link((i+1)%12,'Next · '+titles[(i+1)%12]+' →')+'</div>'))
  if i>=6:main.append(html.fromstring('<nav class="sub">'+''.join(link(j) for j in range(6,12))+'</nav>'))
  main.append(html.fromstring('<h1 id="heading">'+titles[i]+'</h1>'))
  if i<6:
   main.append(eid('period'))
   if i==1:
    main.append(html.fromstring(read('board.tpl')))
    main.append(html.fromstring('<h2 style="margin:30px 0 12px">Product detail</h2>'))
   main.append(finder);main.append(eid('notice'))
   main.append(html.fromstring('<output id="healthBadge" aria-live="polite"></output>'))
  else:main.append(html.fromstring('<p id="subtitle"></p>'))
  if i==3:main.append(html.fromstring(read('ledger.tpl')))
  panel=html.Element('div',id='panel')
  panel.append(area);main.append(panel)
  if i==1:
   show(html.fromstring('<section><h2 id="summaryName"></h2><div id="metrics"></div><p id="summaryText"></p></section>'));show(eid('export'))
  if i==2:show(eid('chart').getparent())
  if i in [3,4]:
   agent=eid('why').getparent()
   agent.xpath('.//h2')[0].text='Stock planner' if i==3 else 'Promotion simulator'
   if i==3:
    for q in ('promo','offer','anchor','risk'):hidden.append(eid(q))
    agent.xpath('.//hr')[0].set('hidden','hidden')
   show(agent);show(eid('export'))
  if i==5:show(eid('pairs').getparent())
  if i>=6:
   main.append(html.fromstring('<aside id="takeaway"></aside>'))
  if i==10:main.append(eid('methods'))
  main.append(hidden.xpath('./footer')[0])
 block=html.fromstring(hero[hero.index('<div class="hero">'):hero.index('<dialog')])
 block.xpath('.//div[@class="caption"]/span')[0].text='Drag to rotate · '+captions[i]
 if i:
  scene=block.xpath('.//div[@class="scene"]')[0]
  panel.append(scene)
  block.xpath('.//button[@id="model"]')[0].drop_tree()
  hidden.append(block)
 else:
  block.set('id','warehouse')
  main.insert(0,html.fromstring(read('storefront.tpl')))
  main.insert(1,block)
  block.xpath('.//button[@class="go"]')[0].getparent().replace(block.xpath('.//button[@class="go"]')[0],html.fromstring(link(1,'Open dashboard　→')))
  block.xpath('.//button[@id="model"]')[0].drop_tree()
  block.xpath('.//div[@class="copy"]')[0].insert(4,html.fromstring(link(6,'View research ↗')))
  main.append(html.fromstring('<div class="tiles">'+''.join(link(j,titles[j]+' ↗') for j in range(2,6))+'</div>'))
 guide=html.fromstring('<details class="guide"><summary>How to use this page · Hinglish</summary><p></p></details>')
 guide.xpath('p')[0].text=guides[i]
 if i:main.xpath('./h1')[0].addnext(guide)
 else:main.append(guide)
 scripts=['data' ,'blend','review','evidence','state','stock','app','scene','views','commerce','ledger']
 write(k+'.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nexorit · '+titles[i]+'</title><link rel="stylesheet" href="style.css"></head><body data-view="'+k+'">'+nav+html.tostring(main,encoding='unicode')+''.join('<script src="'+x+'.js"></script>' for x in scripts)+'</body></html>')
