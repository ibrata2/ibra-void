import * as T from 'three';
const oval = new T.SphereGeometry(1, 14, 12);
const sleeve = new T.CapsuleGeometry(0.5, 1, 5, 12);
const cube = new T.BoxGeometry();
const material = (color, roughness = 0.87) => new T.MeshStandardMaterial({color, roughness});
const black = material(0x28282b), trim = material(0xd8d4c2);
const looks = [
  [0xb27232, 0x3b505c, 0xb67d58, 0x29201e, 'worker'],
  [0x426776, 0x2b3546, 0xcf9b76, 0x473026, 'bag'],
  [0x735958, 0x555e68, 0x90634c, 0x211b19, 'coat'],
  [0x895465, 0x343a42, 0xd1a383, 0x30211e, 'scarf'],
  [0x748066, 0x3d4145, 0xab765f, 0x564337, 'bag']
].map(([jog, leg, face, top, type]) => ({coat:material(jog), pants:material(leg), skin:material(face,.57), hair:material(top), type}));
function put(parent, geo, mat, x,y,z,w,h,d) {
  const m = new T.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m); return m;
}
export function person(index) {
  const {coat,pants,skin,hair,type} = looks[index % looks.length];
  const mesh = new T.Group(), body = new T.Group();
  mesh.add(body); body.scale.setScalar(.95 + index % 6 * .027);
  put(body,oval,pants,0,.88,0,.19,.14,.106);
  put(body,sleeve,coat,0,1.14,0,.39,.25,.245);
  put(body,oval,coat,0,1.255,0,.228,.132,.122);
  put(body,oval,skin,0,1.393,0,.069,.097,.066);
  put(body,oval,skin,0,1.56,.012,.114,.15,.112);
  put(body,oval,skin,0,1.5,.042,.087,.08,.081);
  put(body,oval,skin,0,1.553,.128,.026,.035,.026);
  put(body,oval,hair,0,1.628,-.015,.115,.098,.116);
  put(body,oval,hair,-.02,1.605,-.043,.102,.092,.097);
  put(body,cube,black,0,1.14,.127,.015,.37,.012);
  put(body,cube,trim,0,1.255,.139,.025,.033,.014);
  const joints=[];
  for (const side of [-1,1]) {
    put(body,oval,skin,side*.11,1.554,.012,.024,.04,.021);
    put(body,oval,black,side*.047,1.577,.11,.016,.008,.009);
    put(body,cube,trim,side*.079,1.35,.103,.089,.02,.012).rotation.z=side*.17;
    const arm=new T.Group(); arm.position.set(side*.213,1.29,0); arm.rotation.z=side*.1; body.add(arm);
    put(arm,sleeve,coat,0,-.12,0,.12,.18,.132);
    put(arm,sleeve,coat,0,-.31,.031,.095,.139,.11);
    put(arm,oval,skin,0,-.438,.037,.047,.064,.042);
    const leg=new T.Group(); leg.position.set(side*.106,.918,0); body.add(leg);
    put(leg,sleeve,pants,0,-.21,0,.174,.257,.163);
    const knee=new T.Group(); knee.position.y=-.407; leg.add(knee);
    put(knee,sleeve,pants,0,-.18,.009,.135,.244,.13);
    put(knee,oval,black,0,-.41,.073,.078,.075,.147);
    put(knee,cube,trim,0,-.445,.069,.144,.034,.219);
    joints.push({arm,leg,knee});
  }
  if(type==='worker'){
    put(body,oval,trim,0,1.67,.006,.137,.086,.142);
    put(body,oval,trim,0,1.655,.097,.132,.022,.108);
    for(const y of [1.03,1.15]) put(body,cube,trim,0,y,.132,.31,.022,.012);
  }
  if(type==='bag'){
    put(body,sleeve,black,0,1.145,-.145,.28,.195,.151);
    for(const x of [-.118,.118]) put(body,cube,black,x,1.211,.134,.029,.237,.02);
  }
  if(type==='coat') put(body,sleeve,coat,0,.885,-.012,.353,.263,.219);
  if(type==='scarf'){
    put(body,oval,trim,0,1.383,0,.113,.041,.099);
    put(body,cube,trim,.079,1.235,.113,.061,.244,.024);
  }
  mesh.userData.walk = cycle => {
    body.position.y = Math.abs(Math.sin(cycle)) * .044;
    body.rotation.y = Math.sin(cycle) * .056;
    for(const [i,{arm,leg,knee}] of joints.entries()){
      const swing=Math.sin(cycle+i*Math.PI);
      arm.rotation.x=-swing*.4; leg.rotation.x=swing*.47; knee.rotation.x=Math.max(0,swing)*.68;
    }
  };
  return mesh;
}
