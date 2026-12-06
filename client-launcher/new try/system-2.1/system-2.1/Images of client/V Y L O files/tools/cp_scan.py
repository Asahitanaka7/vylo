import struct, zipfile, sys, glob

def read_cp(data):
    cp_count = struct.unpack('>H', data[8:10])[0]
    cp = {}
    i = 1
    pos = 10
    while i < cp_count:
        tag = data[pos]; pos += 1
        if tag == 1:
            ln = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
            cp[i] = ('utf8', data[pos:pos+ln].decode('utf8', 'replace')); pos += ln
        elif tag in (7, 8, 16, 19, 20):
            cp[i] = ('ref', struct.unpack('>H', data[pos:pos+2])[0]); pos += 2
        elif tag in (3, 4):
            cp[i] = ('raw', data[pos:pos+4]); pos += 4
        elif tag in (9, 10, 11, 12, 17, 18):
            cp[i] = ('pair', struct.unpack('>HH', data[pos:pos+4])); pos += 4
        elif tag in (5, 6):
            cp[i] = ('long', data[pos:pos+8]); pos += 8; i += 1
        elif tag == 15:
            cp[i] = ('mh', data[pos:pos+3]); pos += 3
        else:
            raise Exception(f"unknown cp tag {tag}")
        i += 1
    return cp, pos

def utf8(cp, idx):
    return cp[idx][1] if cp[idx][0] == 'utf8' else None

def class_name(cp, idx):
    return utf8(cp, cp[idx][1])

def methods(data):
    cp, pos = read_cp(data)
    pos += 6  # access, this, super
    ifc = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2 + ifc*2
    fld = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
    for _ in range(fld):
        pos += 6
        ac = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
        for __ in range(ac):
            pos += 2
            ln = struct.unpack('>I', data[pos:pos+4])[0]; pos += 4 + ln
    mc = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
    out = {}
    for _ in range(mc):
        _, ni, di = struct.unpack('>HHH', data[pos:pos+6]); pos += 6
        name = utf8(cp, ni); desc = utf8(cp, di)
        ac = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
        code = None
        for __ in range(ac):
            ani = struct.unpack('>H', data[pos:pos+2])[0]; pos += 2
            aln = struct.unpack('>I', data[pos:pos+4])[0]; pos += 4
            adata = data[pos:pos+aln]; pos += aln
            if utf8(cp, ani) == 'Code':
                code = adata
        out[(name, desc)] = code
    return cp, out

FIXED = {}
for o in range(0x100):
    FIXED[o] = 1
FIXED.update({0x10:2,0x11:3,0x12:2,0x13:3,0x14:3,0x15:2,0x16:2,0x17:2,0x18:2,0x19:2,
0x36:2,0x37:2,0x38:2,0x39:2,0x3a:2,0x84:4,0x99:3,0x9a:3,0x9b:3,0x9c:3,0x9d:3,0x9e:3,
0x9f:3,0xa0:3,0xa1:3,0xa2:3,0xa3:3,0xa4:3,0xa5:3,0xa6:3,0xa7:3,0xa8:3,0xa9:2,0xaa:-1,
0xab:-1,0xb2:3,0xb3:3,0xb4:3,0xb5:3,0xb6:5,0xb7:5,0xb8:5,0xb9:5,0xba:5,0xbb:3,0xbc:2,
0xbd:3,0xc0:3,0xc1:3,0xc4:6,0xc5:4,0xc6:3,0xc7:3,0xc8:5,0xc9:5})

def invokes(cp, code):
    res = []
    # Code attribute: max_stack(2) max_locals(2) code_length(4) then instructions
    code_len = struct.unpack('>I', code[4:8])[0]
    pos = 8
    n = 8 + code_len
    while pos < n:
        op = code[pos]
        if op in (0xb6, 0xb7, 0xb8, 0xb9, 0xba):
            idx = struct.unpack('>H', code[pos+1:pos+3])[0]
            e = cp.get(idx)
            try:
                _ok = e is not None and e[0] == 'pair' and cp[e[1][0]][0] == 'ref'
            except (KeyError, TypeError, IndexError):
                _ok = False
            if op != 0xba and not _ok:
                raise Exception(f"desync at code pos {pos}, op=0x{op:02x}, idx={idx}, e={e}")
            if e and e[0] == 'pair':
                try:
                    owner = class_name(cp, e[1][0])
                except Exception:
                    owner = '<indy>'
                nat = cp[e[1][1]]
                nm = utf8(cp, nat[1][0]); ds = utf8(cp, nat[1][1])
                res.append((owner, nm, ds))
            pos += 3 if op in (0xb6, 0xb7, 0xb8) else 5
            continue
        if op == 0xaa:  # tableswitch pad
            pos2 = (pos + 4) & ~3
            default, low, high = struct.unpack('>iii', code[pos2:pos2+12])
            pos = pos2 + 12 + (high - low + 1) * 4
            continue
        if op == 0xab:  # lookupswitch pad
            pos2 = (pos + 4) & ~3
            default, npairs = struct.unpack('>ii', code[pos2:pos2+8])
            pos = pos2 + 8 + npairs * 8
            continue
        if op == 0xc4:  # wide
            op2 = code[pos+1]
            pos += 6 if op2 == 0x84 else 4
            continue
        pos += FIXED.get(op, 1)
    if pos > n:
        raise Exception(f"walk desync: pos={pos} n={n}")
    return res

if __name__ == '__main__':
    jar = sys.argv[1]
    cls = sys.argv[2]
    meth = sys.argv[3]
    mname, mdesc = meth.split('(', 1)
    mdesc = '(' + mdesc
    with zipfile.ZipFile(jar) as z:
        data = z.read(cls)
    cp, meths = methods(data)
    code = meths.get((mname, mdesc))
    if code is None:
        print("method not found; have:", sorted(meths)[:60]); sys.exit(1)
    for o, n, d in invokes(cp, code):
        print(f"  {o}.{n}{d}")
