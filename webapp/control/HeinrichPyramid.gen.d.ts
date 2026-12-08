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

        /**
         * Gets current value of property "title".
         *
         * Default value is: ""
         * @returns Value of property "title"
         */
        getTitle(): string;

        /**
         * Sets a new value for property "title".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [title=""] New value for property "title"
         * @returns Reference to "this" in order to allow method chaining
         */
        setTitle(title: string): this;

        // property: tiers

        /**
         * Gets current value of property "tiers".
         *
         * Default value is: []
         * @returns Value of property "tiers"
         */
        getTiers(): object[];

        /**
         * Sets a new value for property "tiers".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: []
         * @param [tiers=[]] New value for property "tiers"
         * @returns Reference to "this" in order to allow method chaining
         */
        setTiers(tiers: object[]): this;

        // property: showContour

        /**
         * Gets current value of property "showContour".
         *
         * Default value is: false
         * @returns Value of property "showContour"
         */
        getShowContour(): boolean;

        /**
         * Sets a new value for property "showContour".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: false
         * @param [showContour=false] New value for property "showContour"
         * @returns Reference to "this" in order to allow method chaining
         */
        setShowContour(showContour: boolean): this;

        // property: interactive

        /**
         * Gets current value of property "interactive".
         *
         * Default value is: false
         * @returns Value of property "interactive"
         */
        getInteractive(): boolean;

        /**
         * Sets a new value for property "interactive".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: false
         * @param [interactive=false] New value for property "interactive"
         * @returns Reference to "this" in order to allow method chaining
         */
        setInteractive(interactive: boolean): this;

        // property: selectedTier

        /**
         * Gets current value of property "selectedTier".
         *
         * Default value is: ""
         * @returns Value of property "selectedTier"
         */
        getSelectedTier(): string;

        /**
         * Sets a new value for property "selectedTier".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [selectedTier=""] New value for property "selectedTier"
         * @returns Reference to "this" in order to allow method chaining
         */
        setSelectedTier(selectedTier: string): this;

        // event: selectTier

        /**
         * Attaches event handler "fn" to the "selectTier" event of this "HeinrichPyramid".
         *
         * When called, the context of the event handler (its "this") will be bound to "oListener" if specified,
         * otherwise it will be bound to this "HeinrichPyramid" itself.
         *
         * @param fn The function to be called when the event occurs
         * @param listener Context object to call the event handler with. Defaults to this "HeinrichPyramid" itself
         *
         * @returns Reference to "this" in order to allow method chaining
         */
        attachSelectTier(fn: (event: HeinrichPyramid$SelectTierEvent) => void, listener?: object): this;

        /**
         * Attaches event handler "fn" to the "selectTier" event of this "HeinrichPyramid".
         *
         * When called, the context of the event handler (its "this") will be bound to "oListener" if specified,
         * otherwise it will be bound to this "HeinrichPyramid" itself.
         *
         * @param data An application-specific payload object that will be passed to the event handler along with the event object when firing the event
         * @param fn The function to be called when the event occurs
         * @param listener Context object to call the event handler with. Defaults to this "HeinrichPyramid" itself
         *
         * @returns Reference to "this" in order to allow method chaining
         */
        attachSelectTier<CustomDataType extends object>(data: CustomDataType, fn: (event: HeinrichPyramid$SelectTierEvent, data: CustomDataType) => void, listener?: object): this;

        /**
         * Detaches event handler "fn" from the "selectTier" event of this "HeinrichPyramid".
         *
         * The passed function and listener object must match the ones used for event registration.
         *
         * @param fn The function to be called, when the event occurs
         * @param listener Context object on which the given function had to be called
         * @returns Reference to "this" in order to allow method chaining
         */
        detachSelectTier(fn: (event: HeinrichPyramid$SelectTierEvent) => void, listener?: object): this;

        /**
         * Fires event "selectTier" to attached listeners.
         *
         * @param parameters Parameters to pass along with the event
         * @param [mParameters.tierKey]
         *
         * @returns Reference to "this" in order to allow method chaining
         */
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
