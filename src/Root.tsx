import React from "react";
import { Composition } from "remotion";
import { StarterTest, STARTER_FRAMES } from "./videos/_starter/test/StarterTest";
import { Dutchman, DUTCHMAN_FRAMES } from "./videos/dutchman/Dutchman";
import { Kuntilanak, KUNTILANAK_FRAMES } from "./videos/kuntilanak/Kuntilanak";
import { KuntilanakEp2, KUNTILANAK_EP2_FRAMES } from "./videos/kuntilanak-ep2/KuntilanakEp2";
import { KeretaHantu, KERETA_HANTU_FRAMES } from "./videos/stok-ep05-kereta-hantu/KeretaHantu";
import { LeakSawah, LEAK_SAWAH_FRAMES } from "./videos/stok-ep08-leak-sawah/LeakSawah";
import { KuyangPuskesmas, KUYANG_PUSKESMAS_FRAMES } from "./videos/stok-ep11-kuyang-puskesmas/KuyangPuskesmas";
import { BanaspatiGarduListrik, BANASPATI_GARDU_LISTRIK_FRAMES } from "./videos/stok-ep14-banaspati-gardu-listrik/BanaspatiGarduListrik";
import { TuyulKiosPulsa, TUYUL_KIOS_PULSA_FRAMES } from "./videos/stok-ep17-tuyul-kios-pulsa/TuyulKiosPulsa";
import { SundelBolongSumurTua, SUNDEL_BOLONG_SUMUR_TUA_FRAMES } from "./videos/stok-ep20-sundel-bolong-sumur-tua/SundelBolongSumurTua";
import { LawangSewuSeribuPintu, LAWANG_SEWU_SERIBU_PINTU_FRAMES } from "./videos/stok-ep23-lawang-sewu-seribu-pintu/LawangSewuSeribuPintu";
import { WeweGombelAlunAlun, WEWE_GOMBEL_ALUN_ALUN_FRAMES } from "./videos/stok-ep26-wewe-gombel-alun-alun/WeweGombelAlunAlun";

import { JanganKencingDiPohonBesar, JANGAN_KENCING_DI_POHON_BESAR_FRAMES } from "./videos/stok-ep30-jangan-kencing-di-pohon-besar/JanganKencingDiPohonBesar";
import { JanganTidurMenghadapCermin, JANGAN_TIDUR_MENGHADAP_CERMIN_FRAMES } from "./videos/stok-ep33-jangan-tidur-menghadap-cermin/JanganTidurMenghadapCermin";
import { TuyulATM, TUYUL_ATM_FRAMES } from "./videos/stok-ep35-tuyul-atm/TuyulATM";
import { WeweGombelRumahBidan, WEWE_GOMBEL_RUMAH_BIDAN_FRAMES } from "./videos/stok-ep38-wewe-gombel-rumah-bidan/WeweGombelRumahBidan";
import { PocongRumahKosong, POCONG_RUMAH_KOSONG_FRAMES } from "./videos/stok-ep40-pocong-rumah-kosong/PocongRumahKosong";
import { JanganDudukDiAtasBantal, JANGAN_DUDUK_DI_ATAS_BANTAL_FRAMES } from "./videos/stok-ep42-jangan-duduk-di-atas-bantal/JanganDudukDiAtasBantal";
import { GenderuwoTerminal, GENDERUWO_TERMINAL_FRAMES } from "./videos/stok-ep47-genderuwo-terminal/GenderuwoTerminal";
import { JanganTidurKakiPintu, JANGAN_TIDUR_KAKI_PINTU_FRAMES } from "./videos/stok-ep50-jangan-tidur-dengan-kaki-menghadap-pintu/JanganTidurKakiPintu";

import { Film as TikTokEdu02Film, FILM_FRAMES as TikTokEdu02Frames } from "./videos/tiktok-edukasi-ep02-laundry-romawi/Film";
import { Film as TikTokEdu08Film, FILM_FRAMES as TikTokEdu08Frames } from "./videos/tiktok-edukasi-ep08-oxford-aztek/Film";
import { Film as TikTokEdu05Film, FILM_FRAMES as TikTokEdu05Frames } from "./videos/tiktok-edukasi-ep05-cokelat-microwave/Film";
import { Film as TesEmuKartunFilm, FILM_FRAMES as TesEmuKartunFrames } from "./videos/tes-edukasi-kartun-emu/Film";
import { Film as EduKartunEp10AxolotlFilm, FILM_FRAMES as EduKartunEp10AxolotlFrames } from "./videos/edukasi-kartun-ep10-axolotl/Film";
import { Film as EduKartunEp08Film, FILM_FRAMES as EduKartunEp08Frames } from "./videos/edukasi-kartun-ep08-gergaji-mesin/Film";
// Register each new short here, e.g.:
// <Composition id="MyShort" component={MyShort} durationInFrames={MY_FRAMES} fps={30} width={1080} height={1920} />
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StarterTest" component={StarterTest} durationInFrames={STARTER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dutchman" component={Dutchman} durationInFrames={DUTCHMAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Kuntilanak" component={Kuntilanak} durationInFrames={KUNTILANAK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuntilanakEp2" component={KuntilanakEp2} durationInFrames={KUNTILANAK_EP2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KeretaHantu" component={KeretaHantu} durationInFrames={KERETA_HANTU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LeakSawah" component={LeakSawah} durationInFrames={LEAK_SAWAH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuyangPuskesmas" component={KuyangPuskesmas} durationInFrames={KUYANG_PUSKESMAS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BanaspatiGarduListrik" component={BanaspatiGarduListrik} durationInFrames={BANASPATI_GARDU_LISTRIK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TuyulKiosPulsa" component={TuyulKiosPulsa} durationInFrames={TUYUL_KIOS_PULSA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SundelBolongSumurTua" component={SundelBolongSumurTua} durationInFrames={SUNDEL_BOLONG_SUMUR_TUA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LawangSewuSeribuPintu" component={LawangSewuSeribuPintu} durationInFrames={LAWANG_SEWU_SERIBU_PINTU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WeweGombelAlunAlun" component={WeweGombelAlunAlun} durationInFrames={WEWE_GOMBEL_ALUN_ALUN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganKencingDiPohonBesar" component={JanganKencingDiPohonBesar} durationInFrames={JANGAN_KENCING_DI_POHON_BESAR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganTidurMenghadapCermin" component={JanganTidurMenghadapCermin} durationInFrames={JANGAN_TIDUR_MENGHADAP_CERMIN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TuyulATM" component={TuyulATM} durationInFrames={TUYUL_ATM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WeweGombelRumahBidan" component={WeweGombelRumahBidan} durationInFrames={WEWE_GOMBEL_RUMAH_BIDAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PocongRumahKosong" component={PocongRumahKosong} durationInFrames={POCONG_RUMAH_KOSONG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganDudukDiAtasBantal" component={JanganDudukDiAtasBantal} durationInFrames={JANGAN_DUDUK_DI_ATAS_BANTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GenderuwoTerminal" component={GenderuwoTerminal} durationInFrames={GENDERUWO_TERMINAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganTidurKakiPintu" component={JanganTidurKakiPintu} durationInFrames={JANGAN_TIDUR_KAKI_PINTU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu02" component={TikTokEdu02Film} durationInFrames={TikTokEdu02Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu08" component={TikTokEdu08Film} durationInFrames={TikTokEdu08Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu05" component={TikTokEdu05Film} durationInFrames={TikTokEdu05Frames} fps={30} width={1080} height={1920} />
    <Composition id="TesEmuKartun" component={TesEmuKartunFilm} durationInFrames={TesEmuKartunFrames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartunEp10Axolotl" component={EduKartunEp10AxolotlFilm} durationInFrames={EduKartunEp10AxolotlFrames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartunEp08" component={EduKartunEp08Film} durationInFrames={EduKartunEp08Frames} fps={30} width={1080} height={1920} />
  </>
);
