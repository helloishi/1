# r27d_findings.py <projectDir>: "What AI says, and what you do about it" moves from the examples block to the very end of the detailed page (after news and the pilot)
import sys
d = sys.argv[1]
p = f'{d}/index.html'; s = open(p).read()
start = s.index('      <!-- What AI says, and what you do about it (part of the examples block) -->\n')
end_marker = '      </div>\n    </section>\n\n    <!-- 04b How it works'
end = s.index(end_marker, start)
block = s[start:end + len('      </div>\n')]
assert block.count('<div class="find" id="findings">') == 1
s = s[:start] + s[end + len('      </div>\n'):]
block = block.replace('<!-- What AI says, and what you do about it (part of the examples block) -->', '<!-- What AI says, and what you do about it: the detailed example, last on the page -->')
assert block.count('Pilot terms ↓') == 1
block = block.replace('Pilot terms ↓', 'Pilot terms ↑')
tail = '    </section>\n\n  </main>'
assert s.count(tail) == 1
s = s.replace(tail, '    </section>\n\n    <section class="sec view-full" id="findings-sec" aria-label="What AI says, and what you do about it">\n' + block + '    </section>\n\n  </main>')
open(p, 'w').write(s); print('r27d ok')
