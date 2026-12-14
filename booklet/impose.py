# 騎馬釘拼版：A5 直式頁 → A4 橫式雙面；背面整頁轉 180°
# 用法：python3 impose.py 輸入A5.pdf 輸出A4.pdf
import sys
from pypdf import PdfReader, PdfWriter, Transformation, PageObject
src, out = sys.argv[1], sys.argv[2]
r = PdfReader(src); pages = list(r.pages); n = len(pages)
assert n % 4 == 0, f"頁數 {n} 不是 4 的倍數"
W, H = float(pages[0].mediabox.width), float(pages[0].mediabox.height)
w = PdfWriter()
def sheet(left, right, rot):
    s = PageObject.create_blank_page(width=2 * W, height=H)
    for idx, x0 in ((left, 0), (right, W)):
        p = pages[idx]
        if rot:  # 整面轉 180°：左右對調並倒轉
            t = Transformation().rotate(180).translate(2 * W - x0, H)
        else:
            t = Transformation().translate(x0, 0)
        s.merge_transformed_page(p, t)
    w.add_page(s)
for i in range(n // 4):
    sheet(n - 1 - 2 * i, 2 * i, False)        # 正面：左 = 後面的頁、右 = 前面的頁
    sheet(2 * i + 1, n - 2 - 2 * i, True)     # 背面（轉 180°）
w.write(out)
print(f"拼版完成：{n} 頁 → {n // 2} 面（{n // 4} 張 A4 雙面）")
