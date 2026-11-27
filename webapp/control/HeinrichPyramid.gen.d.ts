import Event from "sap/ui/base/Event";
import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./HeinrichPyramid" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $HeinrichPyramidSettings extends $ControlSettings {
        title?: string | PropertyBindingInfo;
        tiers?: object[] | PropertyBindingInfo | `{${string}}`;
        showContour?: boolean | PropertyBindingInfo | `{${string}}`;
        interactive?: boolean | PropertyBindingInfo | `{${string}}`;
        selectedTier?: string | PropertyBindingInfo;
        selectTier?: (event: HeinrichPyramid$SelectTierEvent) => void;
    }

    export default interface HeinrichPyramid {

        // property: title
        getTitle(): string;
        setTitle(title: string): this;

        // property: tiers
        getTiers(): object[];
        setTiers(tiers: object[]): this;

        // property: showContour
        getShowContour(): boolean;
        setShowContour(showContour: boolean): this;

        // property: interactive
        getInteractive(): boolean;
        setInteractive(interactive: boolean): this;

        // property: selectedTier
        getSelectedTier(): string;
        setSelectedTier(selectedTier: string): this;

        // event: selectTier
        attachSelectTier(fn: (event: HeinrichPyramid$SelectTierEvent) => void, listener?: object): this;
        attachSelectTier<CustomDataType extends object>(data: CustomDataType, fn: (event: HeinrichPyramid$SelectTierEvent, data: CustomDataType) => void, listener?: object): this;
        detachSelectTier(fn: (event: HeinrichPyramid$SelectTierEvent) => void, listener?: object): this;
        fireSelectTier(parameters?: HeinrichPyramid$SelectTierEventParameters): this;
    }

    /**
     * Interface describing the parameters of HeinrichPyramid's 'selectTier' event.
     */
    export interface HeinrichPyramid$SelectTierEventParameters {
        tierKey?: string;
    }

    /**
     * Type describing the HeinrichPyramid's 'selectTier' event.
     */
    export type HeinrichPyramid$SelectTierEvent = Event<HeinrichPyramid$SelectTierEventParameters>;
}
