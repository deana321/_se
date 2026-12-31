-- V3：六種模板各自的預設版面（紙張＋文字區＋照片區＋裝飾）
-- 座標系：800 × 1130；photo fileId "" = 空照片位（前端顯示虛線框，V4 可上傳填入）

UPDATE templates SET default_content = '{"version":1,"background":"lined","nodes":[
{"id":"d-title","type":"text","x":60,"y":70,"w":680,"h":70,"text":"♡ 今天的日記 ♡","fontSize":34,"color":"#e75480","bold":true,"align":"center"},
{"id":"d-meta","type":"text","x":60,"y":150,"w":680,"h":40,"text":"＿＿年 ＿＿月 ＿＿日 星期＿＿ 天氣＿＿","fontSize":18,"color":"#655b70","align":"center"},
{"id":"d-body","type":"text","x":70,"y":220,"w":660,"h":750,"text":"今天發生了什麼事呢？\n\n\n（從這裡開始寫——）","fontSize":20,"color":"#3a3342","align":"left"}
]}' WHERE id = 'daily';

UPDATE templates SET default_content = '{"version":1,"background":"grid","nodes":[
{"id":"w-title","type":"text","x":60,"y":60,"w":680,"h":70,"text":"˗ˏˋ 一週回顧 ˎˊ˗","fontSize":32,"color":"#b388d9","bold":true,"align":"center"},
{"id":"w-days","type":"text","x":70,"y":160,"w":660,"h":560,"text":"MON ＿＿＿\nTUE ＿＿＿\nWED ＿＿＿\nTHU ＿＿＿\nFRI ＿＿＿\nSAT ＿＿＿\nSUN ＿＿＿","fontSize":20,"color":"#3a3342","align":"left"},
{"id":"w-todo","type":"text","x":70,"y":750,"w":660,"h":130,"text":"下週待辦：\n□ \n□ ","fontSize":20,"color":"#3a3342","align":"left"},
{"id":"w-memo","type":"memo","x":480,"y":900,"w":250,"h":140,"text":"本週貼紙區 →"}
]}' WHERE id = 'weekly';

UPDATE templates SET default_content = '{"version":1,"background":"floral","nodes":[
{"id":"m-title","type":"text","x":60,"y":60,"w":680,"h":70,"text":"◌ ＿＿月 回憶 ◌","fontSize":30,"color":"#e75480","bold":true,"align":"center"},
{"id":"m-photo","type":"photo","x":150,"y":170,"w":500,"h":420,"fileId":"","frame":"polaroid"},
{"id":"m-cap","type":"text","x":150,"y":610,"w":500,"h":50,"text":"（照片說明）","fontSize":18,"color":"#655b70","align":"center"},
{"id":"m-memo","type":"memo","x":140,"y":700,"w":520,"h":170,"text":"這個月最閃亮的三件事：\n1. \n2. \n3. "}
]}' WHERE id = 'monthly';

UPDATE templates SET default_content = '{"version":1,"background":"blank","nodes":[
{"id":"p-photo1","type":"photo","x":90,"y":80,"w":620,"h":500,"fileId":"","frame":"polaroid"},
{"id":"p-cap","type":"text","x":90,"y":600,"w":620,"h":50,"text":"＿＿年＿＿月＿＿日，＿＿＿＿","fontSize":18,"color":"#655b70","align":"center"},
{"id":"p-photo2","type":"photo","x":420,"y":700,"w":300,"h":220,"rotation":-4,"fileId":"","frame":"film"},
{"id":"p-deco","type":"sticker","x":120,"y":760,"w":120,"h":120},
{"id":"p-dev","type":"text","x":120,"y":900,"w":300,"h":60,"text":"沖洗日期＿＿","fontSize":16,"color":"#655b70","align":"left"}
]}' WHERE id = 'photo';

UPDATE templates SET default_content = '{"version":1,"background":"dot","nodes":[
{"id":"t-title","type":"text","x":60,"y":60,"w":680,"h":70,"text":"✈ ＿＿＿之旅","fontSize":30,"color":"#e75480","bold":true,"align":"center"},
{"id":"t-photo","type":"photo","x":100,"y":180,"w":600,"h":400,"fileId":"","frame":"film"},
{"id":"t-log","type":"text","x":100,"y":610,"w":600,"h":200,"text":"Day 1 ＿＿＿＿\n交通＿＿ 住宿＿＿\n花費＿＿","fontSize":20,"color":"#3a3342","align":"left"},
{"id":"t-memo","type":"memo","x":430,"y":830,"w":270,"h":150,"text":"車票／票根黏這裡 →"}
]}' WHERE id = 'travel';

UPDATE templates SET default_content = '{"version":1,"background":"floral","nodes":[
{"id":"s-title","type":"text","x":60,"y":90,"w":680,"h":100,"text":"♥ Special Day ♥","fontSize":40,"color":"#e75480","bold":true,"align":"center"},
{"id":"s-date","type":"text","x":60,"y":200,"w":680,"h":50,"text":"＿＿年＿＿月＿＿日，是＿＿＿＿的日子","fontSize":20,"color":"#655b70","align":"center"},
{"id":"s-photo","type":"photo","x":200,"y":290,"w":400,"h":340,"fileId":"","frame":"polaroid"},
{"id":"s-deco1","type":"sticker","x":110,"y":300,"w":110,"h":110},
{"id":"s-deco2","type":"sticker","x":580,"y":560,"w":110,"h":110},
{"id":"s-memo","type":"memo","x":150,"y":670,"w":500,"h":180,"text":"想對未來的自己說：\n"}
]}' WHERE id = 'special';
