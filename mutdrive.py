import re, subprocess, sys

M = '/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/mutate-SGS-229'
RUN = '/home/choin/git/code-factory/scripts/run.sh'


def main():
    path, old, new, spec = sys.argv[1:5]
    grep = sys.argv[5] if len(sys.argv) > 5 else None
    full = f'{M}/{path}'
    s = open(full).read()
    assert s.count(old) >= 1, 'old text not found'
    open(full, 'w').write(s.replace(old, new, 1))
    cmd = f'timeout 400 npx playwright test {spec} --reporter=line --max-failures=0 --retries=0'
    if grep:
        cmd += f' -g "{grep}"'
    r = subprocess.run(['bash', RUN, M, cmd + ' 2>&1'], capture_output=True, text=True)
    out = r.stdout + r.stderr
    subprocess.run(['git', 'checkout', '--', path], cwd=M)
    d = subprocess.run(['git', 'diff', '--exit-code'], cwd=M).returncode
    print('reset diff exit', d)
    for m in sorted(set(re.findall(r'(acceptance/[\w.-]+\.spec\.ts:\d+):\d+', out))):
        print('FAIL-AT', m)
    print(re.findall(r'\d+ (?:passed|failed)[^\n]*', out))


main()
