from pathlib import Path
import sys,shutil,re
root=Path(sys.argv[1])
for tier,count,pattern in [('daily',7,r'\d{4}-\d\d-\d\d-\d{6}'),('weekly',4,r'\d{4}-W\d\d'),('monthly',3,r'\d{4}-\d\d')]:
    dirs=sorted(d for d in (root/tier).iterdir() if re.fullmatch(pattern,d.name) and (d/'manifest.json').is_file())
    seen=set()
    for d in reversed(dirs):
        bucket=d.name[:10] if tier=='daily' else d.name
        if bucket in seen or len(seen)>=count:
            shutil.rmtree(d)
        else:
            seen.add(bucket)
