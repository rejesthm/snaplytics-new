import React, { useState } from "react";
import {
    View,
    Text,
    Pressable,
    Platform,
    Modal,
    TouchableOpacity,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Icon from "./Icon";
import { colors, spacing, radii } from "../constants/theme";

function toYYYYMMDD(d) {
    if (!d || !(d instanceof Date)) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseDate(str) {
    if (!str || typeof str !== "string") return null;
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const [, y, m, d] = match.map(Number);
    const date = new Date(y, m - 1, d);
    if (isNaN(date.getTime())) return null;
    return date;
}

const baseInputStyle = {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.foreground,
    backgroundColor: "#fff",
};

export default function DatePickerField({
    value,
    onChange,
    placeholder = "Select date",
    style,
    minimumDate,
}) {
    const [showPicker, setShowPicker] = useState(false);

    const dateObj = value ? parseDate(value) : null;
    const displayDate = dateObj ? toYYYYMMDD(dateObj) : "";
    const minDate = minimumDate || new Date();

    const handleChange = (event, selectedDate) => {
        if (Platform.OS === "android") {
            setShowPicker(false);
        }
        if (event.type === "set" && selectedDate) {
            onChange(toYYYYMMDD(selectedDate));
        }
    };

    const triggerContent = (
        <View
            style={[
                {
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    ...baseInputStyle,
                },
                style,
            ]}
        >
            <Text
                style={{
                    fontSize: 14,
                    color: displayDate ? colors.foreground : colors.mutedForeground,
                    flex: 1,
                }}
            >
                {displayDate || placeholder}
            </Text>
            <Icon
                name="calendar-outline"
                size={18}
                color={colors.mutedForeground}
                style={{ marginLeft: spacing.sm }}
            />
        </View>
    );

    if (Platform.OS === "web") {
        return (
            <View style={{ position: "relative", width: "100%" }}>
                <Pressable onPress={() => setShowPicker(true)}>
                    {triggerContent}
                </Pressable>
                {showPicker && (
                    <Modal
                        visible
                        transparent
                        animationType="fade"
                        onRequestClose={() => setShowPicker(false)}
                    >
                        <Pressable
                            style={{
                                flex: 1,
                                backgroundColor: "rgba(0,0,0,0.5)",
                                justifyContent: "center",
                                alignItems: "center",
                            }}
                            onPress={() => setShowPicker(false)}
                        >
                            <Pressable
                                onPress={(e) => e.stopPropagation()}
                                style={{
                                    backgroundColor: "#fff",
                                    borderRadius: radii.lg,
                                    padding: spacing.xl,
                                    minWidth: 320,
                                }}
                            >
                                <input
                                    type="date"
                                    value={value || ""}
                                    onChange={(e) => {
                                        onChange(e.target.value || "");
                                        setShowPicker(false);
                                    }}
                                    min={toYYYYMMDD(minDate)}
                                    autoFocus
                                    style={{
                                        width: "100%",
                                        padding: 12,
                                        fontSize: 16,
                                        border: `2px solid ${colors.border}`,
                                        borderRadius: radii.sm,
                                        color: colors.foreground,
                                        backgroundColor: "#fff",
                                        boxSizing: "border-box",
                                        outline: "none",
                                    }}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPicker(false)}
                                    style={{
                                        marginTop: spacing.lg,
                                        paddingVertical: spacing.md,
                                        backgroundColor: colors.accent,
                                        borderRadius: radii.sm,
                                        alignItems: "center",
                                    }}
                                >
                                    <Text
                                        style={{
                                            fontSize: 14,
                                            fontWeight: "600",
                                            color: colors.accentForeground,
                                        }}
                                    >
                                        Done
                                    </Text>
                                </TouchableOpacity>
                            </Pressable>
                        </Pressable>
                    </Modal>
                )}
            </View>
        );
    }

    return (
        <View>
            <Pressable onPress={() => setShowPicker(true)}>
                {triggerContent}
            </Pressable>
            {showPicker && Platform.OS === "android" && (
                <DateTimePicker
                    value={dateObj || minDate}
                    mode="date"
                    display="default"
                    onChange={handleChange}
                    minimumDate={minDate}
                />
            )}
            {showPicker && Platform.OS === "ios" && (
                <Modal
                    visible
                    transparent
                    animationType="slide"
                    onRequestClose={() => setShowPicker(false)}
                >
                    <Pressable
                        style={{
                            flex: 1,
                            backgroundColor: "rgba(0,0,0,0.5)",
                            justifyContent: "flex-end",
                        }}
                        onPress={() => setShowPicker(false)}
                    >
                        <Pressable
                            onPress={(e) => e.stopPropagation()}
                            style={{
                                backgroundColor: "#fff",
                                borderTopLeftRadius: radii.lg,
                                borderTopRightRadius: radii.lg,
                                padding: spacing.xl,
                                    paddingBottom: spacing.xxl + 20,
                            }}
                        >
                            <View
                                style={{
                                    flexDirection: "row",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: spacing.lg,
                                }}
                            >
                                <TouchableOpacity
                                    onPress={() => setShowPicker(false)}
                                    style={{
                                        paddingVertical: spacing.sm,
                                        paddingHorizontal: spacing.md,
                                    }}
                                >
                                    <Text
                                        style={{
                                            fontSize: 16,
                                            color: colors.mutedForeground,
                                        }}
                                    >
                                        Cancel
                                    </Text>
                                </TouchableOpacity>
                                <Text
                                    style={{
                                        fontSize: 17,
                                        fontWeight: "600",
                                        color: colors.foreground,
                                    }}
                                >
                                    Select date
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setShowPicker(false)}
                                    style={{
                                        paddingVertical: spacing.sm,
                                        paddingHorizontal: spacing.md,
                                    }}
                                >
                                    <Text
                                        style={{
                                            fontSize: 16,
                                            fontWeight: "600",
                                            color: colors.accent,
                                        }}
                                    >
                                        Done
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            <DateTimePicker
                                value={dateObj || minDate}
                                mode="date"
                                display="spinner"
                                onChange={handleChange}
                                minimumDate={minDate}
                                style={{ height: 200 }}
                            />
                        </Pressable>
                    </Pressable>
                </Modal>
            )}
        </View>
    );
}
