// Each entry is a clearing in the corridor. Waves are authored, not level-scaled copies.
// s swordsman, a archer, m moth, k duelist, h frost archer, f frost moth, r astral mage.
// G gate warden, H star-bow, L last pilot. A '-' separates consecutive waves.
export const CHAPTERS = ['暮星渡口','深潮星海','无光王座','镜中渡口','极夜星海','破晓归途'];
// Stagger ranged reinforcements without changing a room's enemy budget.
function formation(pattern, stage) {
  return pattern.split('-').map((wave, n) => {
    if(stage === 1 || wave.length < 4) return wave;
    const cadence = stage < 6 ? 3 : stage < 16 ? 2 : 1;
    if ((n + stage) % cadence || (stage >= 16 && (n + stage) % 4 === 0)) return wave;
    // Keep at least two close-range threats. Prefer the rear rank.
    const units = [...wave];
    const slot = Math.max(wave.lastIndexOf('s'), wave.lastIndexOf('k'));
    if (slot < 0) return wave;
    units[slot] = 'r';
    return units.join('');
  });
}
export const ROOMS = [
  ['熄灯码头','ssss-ssss-ssss','码头最后一盏灯还亮着。灯芯里，藏着阿澄的红线。'],
  ['回音长阶','ssms-msss-sssm-sssm-msss','我拉了拉红线。远处的钟，照约定响了两声。'],
  ['悬桥哨所','ssas-asss-sssa-sssa-asss-sas-sas','哨兵的箭尾刻着小字，和阿澄的航海日志一模一样。'],
  ['流星庭院','msssa-ssmas-ssams-sssm-amss-mass-sssa','她在日志里写道，“要是我忘了回家，就把围巾借给我。”'],
  ['沉钟门','ssmsa-mssas-msass-asmss-G','巨像松开拳头。掌心那枚船票上，印着我们两个人的名字。'],
  ['逆流锚地','skssm-sksms-msmsk-mssks-msks-mmss-kssm','船票背面是一张星图。航线朝下，直指海底。'],
  ['潮声书库','masms-samsm-mmsma-smsam-smasm-ammms-asmsm','翻开泡湿的书页，竟能听到她的声音。“你来晚了一年。”'],
  ['霜羽航道','skssam-sksmas-kmsams-sksma-ssams-msksm-samsk','冰封的舷窗里，我看见自己躺在唯一的逃生舱里。'],
  ['沉船花园','hssmsk-sshksm-msmskh-msshks-smskhs-mmsshk-mskhss','阿澄把我推出沉船，自己却转身走进了漩涡。'],
  ['断弦灯塔','kssam-sskma-mamks-massk-mkssa-mkmas-H','折断的弓弦在颤动。“别砍断红线。那是我回去的路。”'],
  ['余烬天井','fsskma-ssfamk-kskmaf-ssfam-skmaf-kksfa-kmafs','日蚀升起。我手上的红线，在黑暗中一寸寸发烫。'],
  ['碎镜拱门','khsskm-shkmks-hkskmk-sshkmk-sskmkh-kshkm-skmkh-ksshk','每面镜子里都有一个阿澄，守着不同的夜晚。'],
  ['归航墓地','kfamsk-afkksm-famkkk-mafkks-amskkf-mafkk-mskkf-smafk','石碑上只有我的名字。她把自己的那一半留白了。'],
  ['最后一班船','fhskks-shfskk-hkkksf-kshfsk-skksfh-kkkhfs-kksfhs-skkshf','我在船票上写下今天的日期。王座后传来两声钟响。'],
  ['黑日之心','kasmfs-saksfm-akmfsk-msaksf-smfska-mkaks-L','黑日裂开，里面只有一件空斗篷。红线穿过裂口，伸向海的另一面。'],
  ['倒悬港','kssmfka-sskakfm-kksmfka-sskakfm-kssmfk-kkakfm-kssmfk','头顶的港口落下一把钥匙。钥匙上刻着我们旧船的名字。'],
  ['无主船坞','skmkafs-mkssfak-kkmkafs-mkssfak-skmkafs-mkksfak-skmkaf','船坞里停着两条一模一样的船，只有一条在滴水。'],
  ['雨巷','kkshmas-skksamh-kkkhma-kksamh-kkshma-kkkamh-kkshma-kksamh','我顺着水迹走。雨点落回云里，脚印一步步退向那扇门。'],
  ['旧船票','fksskfh-skfhfks-fkkskfh-skfhfks-fksskf-kfhfkk-fksskf-kfhfks','钥匙转动，门后是半年前的渡口。阿澄正在买两张船票。'],
  ['逆时钟楼','skfkmha-fksahmk-kkfkmh-ksahmk-skfkmh-kkahmk-G','巨像最后一次敲钟。我听见她说，“这回换你掌舵。”'],
  ['静水线','khmsfks-mhkskfs-khmkfks-hkskfs-khmsfk-hkkkfs-khmsfk-hkskfs','海面平得像一面镜子。水下的我松开了红线。'],
  ['鲸骨礁','hkfsmsk-fkhksms-hkfkmsk-fkhksms-hkfsmsk-khkkms-hkfsms-khksms','鲸骨的缝隙卡着一支短笛。吹响时，远处浮起一点灯火。'],
  ['雾中来信','fkhamks-hkfskma-fkhamkk-hkfskma-fkhamks-hkfkkma-fkhamks-kfskma','灯下压着半封信。“我不是不想回来。只要灯还亮着……”'],
  ['冻潮海峡','ksfkhkf-fskfkhk-kkfkhkf-skfkhk-ksfkhk-kkfkhk-ksfkhk-skfkhk-kkfkhk','冰层下有一队船。每一盏灯后，都有人在等领航员。'],
  ['极夜灯室','khsfmak-hkkamf-khkfma-hkkamf-khsfma-hkkamf-khsfma-H','弓弦断开，信的后半页飘下来。“……就还有人没到家。”'],
  ['余光航线','fkshksf-skffskh-fkkhksf-skffskh-fkshksf-kkffskh-fkshksf-skffskh','我把红线系在桅杆上。身后的船一艘接一艘亮了起来。'],
  ['燃星暗礁','kfshkak-sfkkakh-kfkhkak-sfkkakh-kfshka-fkkakh-kfshka-fkkakh-kfkhka','每经过一块暗礁，便有一艘船驶向岸边。雾里终于传来笑声。'],
  ['双生灯','kkfhsmh-fkkhmsh-kkfhkmh-fkkhmsh-kkfhsmh-fkkhmkh-kkfhsm-kkhmsh-kkfhkm','最后只剩两盏灯。阿澄在对面挥手，手里握着红线的另一头。'],
  ['归航之前','hksfkfk-skhkfkf-hkkfkfk-skhkfkf-hksfkfk-kkhkfkf-hksfkfk-skhkfkf-hkkfkf','她问我，“还有谁没到家？”我把那两张船票递给她。'],
  ['破晓之门','kfhksfk-hfkkfsk-kfhkkfk-hfkkfsk-kfhksfk-hfkkfkk-kfhksf-L','我斩开最后一重黑日，把围巾绕上阿澄的肩。两个人的船，终于离港。']
].map(([title,pattern,memory],i)=>({
  n:i+1, title, memory, waves:formation(pattern,i+1),chapter:Math.floor(i/5),
  boss:(i+1)%5===0, hazard:[4,7,9,11,13,14,16,18,19,21,22,24,26,27,28,29].includes(i+1)
}));

export const ENEMIES = {
  s:{name:'残影',hp:46,hit:8,speed:95,reach:88,r:23,wind:.69,delay:1.52},
  r:{name:'幽星术士',hp:52,hit:10,speed:76,reach:615,r:23,wind:.88,delay:2.22,ranged:true},
  a:{name:'弦卫',hp:40,hit:8,speed:67,reach:478,r:21,wind:.83,delay:2.42,ranged:true},
  m:{name:'灯蛾',hp:32,hit:7,speed:95,reach:222,r:17,wind:.7,delay:1.8,fly:true},
  f:{name:'霜蛾',hp:48,hit:10,speed:144,reach:290,r:20,wind:.62,delay:1.9,fly:true},
  k:{name:'折刃',hp:78,hit:11,speed:121,reach:147,r:30,wind:.58,delay:1.65},
  h:{name:'霜羽',hp:58,hit:10,speed:80,reach:516,r:23,wind:.75,delay:2.4,ranged:true},
  G:{name:'沉钟巨像',hp:1560,hit:20,speed:132,reach:187,r:73,wind:.83,delay:.93,boss:true},
  H:{name:'失弦天使',hp:2950,hit:20,speed:131,reach:510,r:54,wind:.75,delay:.86,boss:true,ranged:true},
  L:{name:'蚀日领航者',hp:5200,hit:24,speed:181,reach:297,r:55,wind:.72,delay:.79,boss:true}
};

// cap, icon and school are also used by the reward scene.
export const GIFTS=[
  ['edge','流星刃','每次斩击伤害 +24%',5,'sword',0],
  ['haste','风之羽','攻击速度 +20%',4,'wind',0],
  ['reach','弧光','剑气范围 +38',3,'arc',0],
  ['finish','第三声钟','第三击额外造成 85% 伤害',3,'bell',0],
  ['fury','破晓','暴击率 +13%，暴击伤害翻倍',4,'bolt',0],
  ['pulse','星核','星陨伤害 +45%',4,'meteor',1],
  ['hasteE','回声沙漏','星陨冷却缩短 16%',4,'time',1],
  ['echo','双子星','星陨追加一道 55% 强度的余波',2,'echo',1],
  ['spark','引星','每次斩中敌人，星陨冷却减 0.18 秒',3,'diamond',1],
  ['tide','潮汐','闪避路径造成 46 点伤害',3,'wave',1],
  ['hp','不熄灯','生命上限 +24，立即回复 36 点',4,'heart',2],
  ['shell','月壳','每关开场获得 15 点护盾',3,'shield',2],
  ['life','红线','每击败一名敌人，回复 1 点生命',1,'drop',2],
  ['dodge','踏风','闪避冷却缩短 25%，无敌延长',2,'wing',2],
  ['second','灯塔','本局倒下时复活一次，回复半血',1,'light',2]
].map(([id,name,desc,cap,icon,school])=>({id,name,desc,cap,icon,school}));
export const SCHOOLS=['剑术','星术','守护'];
export const ASCENDED = {
  G:{...ENEMIES.G,name:'逆时巨像',hp:6900,hit:25,speed:165,delay:.78},
  H:{...ENEMIES.H,name:'极夜天使',hp:8700,hit:24,speed:161,delay:.72},
  L:{...ENEMIES.L,name:'终焉领航者',hp:11500,hit:29,speed:208,delay:.65}
};
export function clockText(s){
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
}
export function number(n){ return String(n).padStart(2,'0'); }

