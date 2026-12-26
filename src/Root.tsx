import React from "react";
import { Composition } from "remotion";
import { FrozenPipe, frozenPipeFrames } from "./videos/FrozenPipe";
import { Drip2am, drip2amFrames } from "./videos/Drip2am";
import { LeadsVsJobs, leadsVsJobsFrames } from "./videos/LeadsVsJobs";
import { FurnaceQuiet, furnaceQuietFrames } from "./videos/FurnaceQuiet";
import { Leak, leakFrames } from "./videos/Leak";
import { FourWordQuote, fourWordQuoteFrames } from "./videos/FourWordQuote";
import { Chinook, chinookFrames } from "./videos/Chinook";
import { FinalPayment, finalPaymentFrames } from "./videos/FinalPayment";
import { AwayForChristmas, awayForChristmasFrames } from "./videos/AwayForChristmas";
import { SideTable, sideTableFrames } from "./videos/SideTable";
import { SecondShift, secondShiftFrames } from "./videos/SecondShift";
import { CeilingStain, ceilingStainFrames } from "./videos/CeilingStain";
import { NobodyCame, nobodyCameFrames } from "./videos/NobodyCame";
import { AdCall, adCallFrames } from "./videos/AdCall";
import { AdReply, adReplyFrames } from "./videos/AdReply";
import { AdsBill, adsBillFrames } from "./videos/AdsBill";
import { WallHole, wallHoleFrames } from "./videos/WallHole";
import { BoxingDay, boxingDayFrames } from "./videos/BoxingDay";
import { Cupboard, cupboardFrames } from "./videos/Cupboard";
import { ToiletStop, toiletStopFrames } from "./videos/ToiletStop";
import { PriceShopper, priceShopperFrames } from "./videos/PriceShopper";
import { SinkDrain, sinkDrainFrames } from "./videos/SinkDrain";
import { HowClient, HowPro, howClientFrames, howProFrames } from "./videos/HowItWorks";

export const Root: React.FC = () => (
  <>
    <Composition id="FrozenPipe" component={FrozenPipe} width={1080} height={1920} fps={30} durationInFrames={frozenPipeFrames} />
    <Composition id="Drip2am" component={Drip2am} width={1080} height={1920} fps={30} durationInFrames={drip2amFrames} />
    <Composition id="FurnaceQuiet" component={FurnaceQuiet} width={1080} height={1920} fps={30} durationInFrames={furnaceQuietFrames} />
    <Composition id="Leak" component={Leak} width={1080} height={1920} fps={30} durationInFrames={leakFrames} />
    <Composition id="LeadsVsJobs" component={LeadsVsJobs} width={1080} height={1920} fps={30} durationInFrames={leadsVsJobsFrames} />
    <Composition id="FourWordQuote" component={FourWordQuote} width={1080} height={1920} fps={30} durationInFrames={fourWordQuoteFrames} />
    <Composition id="Chinook" component={Chinook} width={1080} height={1920} fps={30} durationInFrames={chinookFrames} />
    <Composition id="FinalPayment" component={FinalPayment} width={1080} height={1920} fps={30} durationInFrames={finalPaymentFrames} />
    <Composition id="AwayForChristmas" component={AwayForChristmas} width={1080} height={1920} fps={30} durationInFrames={awayForChristmasFrames} />
    <Composition id="SideTable" component={SideTable} width={1080} height={1920} fps={30} durationInFrames={sideTableFrames} />
    <Composition id="SecondShift" component={SecondShift} width={1080} height={1920} fps={30} durationInFrames={secondShiftFrames} />
    <Composition id="CeilingStain" component={CeilingStain} width={1080} height={1920} fps={30} durationInFrames={ceilingStainFrames} />
    <Composition id="NobodyCame" component={NobodyCame} width={1080} height={1920} fps={30} durationInFrames={nobodyCameFrames} />
    <Composition id="AdCall" component={AdCall} width={1080} height={1920} fps={30} durationInFrames={adCallFrames} />
    <Composition id="AdsBill" component={AdsBill} width={1080} height={1920} fps={30} durationInFrames={adsBillFrames} />
    <Composition id="AdReply" component={AdReply} width={1080} height={1920} fps={30} durationInFrames={adReplyFrames} />
    <Composition id="WallHole" component={WallHole} width={1080} height={1920} fps={30} durationInFrames={wallHoleFrames} />
    <Composition id="BoxingDay" component={BoxingDay} width={1080} height={1920} fps={30} durationInFrames={boxingDayFrames} />
    <Composition id="Cupboard" component={Cupboard} width={1080} height={1920} fps={30} durationInFrames={cupboardFrames} />
    <Composition id="ToiletStop" component={ToiletStop} width={1080} height={1920} fps={30} durationInFrames={toiletStopFrames} />
    <Composition id="PriceShopper" component={PriceShopper} width={1080} height={1920} fps={30} durationInFrames={priceShopperFrames} />
    <Composition id="SinkDrain" component={SinkDrain} width={1080} height={1920} fps={30} durationInFrames={sinkDrainFrames} />
    <Composition id="HowClient" component={HowClient} width={1920} height={1080} fps={30} durationInFrames={howClientFrames} />
    <Composition id="HowPro" component={HowPro} width={1920} height={1080} fps={30} durationInFrames={howProFrames} />
  </>
);
